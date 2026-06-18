import type {
  AiProvider,
  ChatMessage,
  GenerationConfig,
  GenerationResult,
} from './provider.interface.js';

export class OpenAiProvider implements AiProvider {
  readonly name = 'openai-compatible';

  async generate(
    messages: ChatMessage[],
    config: GenerationConfig,
  ): Promise<GenerationResult> {
    const baseUrl = (config.baseUrl || 'https://api.openai.com').replace(
      /\/+$/,
      '',
    );

    const body: Record<string, unknown> = {
      model: config.model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    };

    if (config.temperature != null) body.temperature = config.temperature;
    if (config.maxTokens != null) body.max_tokens = config.maxTokens;
    if (config.topP != null) body.top_p = config.topP;

    const res = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const error = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${error}`);
    }

    const data = await res.json();
    const choice = data.choices?.[0];

    if (!choice?.message?.content) {
      throw new Error('OpenAI API: empty response');
    }

    return {
      content: choice.message.content,
      model: data.model ?? config.model,
      inputTokens: data.usage?.prompt_tokens,
      outputTokens: data.usage?.completion_tokens,
    };
  }
}
