import type {
  AiProvider,
  ChatMessage,
  GenerationConfig,
  GenerationResult,
} from './provider.interface.js';

interface GeminiPart {
  text: string;
}

interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export class GoogleProvider implements AiProvider {
  readonly name = 'google';

  async generate(
    messages: ChatMessage[],
    config: GenerationConfig,
  ): Promise<GenerationResult> {
    const baseUrl =
      config.baseUrl ||
      'https://generativelanguage.googleapis.com/v1beta';

    // system 메시지 분리
    let systemInstruction: string | undefined;
    const contents: GeminiContent[] = [];

    for (const msg of messages) {
      if (msg.role === 'system') {
        systemInstruction = systemInstruction
          ? `${systemInstruction}\n${msg.content}`
          : msg.content;
        continue;
      }

      const geminiRole = msg.role === 'assistant' ? 'model' : 'user';

      // Gemini는 같은 role 연속 불가 → 병합
      const prev = contents[contents.length - 1];
      if (prev?.role === geminiRole) {
        prev.parts[0].text += '\n' + msg.content;
      } else {
        contents.push({ role: geminiRole, parts: [{ text: msg.content }] });
      }
    }

    // Gemini는 첫 메시지가 user여야 함
    if (contents[0]?.role !== 'user') {
      contents.unshift({ role: 'user', parts: [{ text: '' }] });
    }

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        ...(config.temperature != null && { temperature: config.temperature }),
        ...(config.maxTokens != null && { maxOutputTokens: config.maxTokens }),
        ...(config.topP != null && { topP: config.topP }),
        ...(config.topK != null && { topK: config.topK }),
      },
    };

    if (systemInstruction) {
      body.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    const url = `${baseUrl}/models/${config.model}:generateContent?key=${config.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const error = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${error}`);
    }

    const data = await res.json();
    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts
      ?.map((p: GeminiPart) => p.text)
      .join('');

    if (!text) {
      const reason = candidate?.finishReason ?? 'unknown';
      throw new Error(`Gemini API: empty response (finishReason: ${reason})`);
    }

    return {
      content: text,
      model: config.model,
      inputTokens: data.usageMetadata?.promptTokenCount,
      outputTokens: data.usageMetadata?.candidatesTokenCount,
    };
  }
}
