import { Injectable } from '@nestjs/common';
import type { ChatMessage } from '../providers/provider.interface.js';
import type { PromptItem, PromptContext } from './prompt.types.js';
import { replaceVariables } from './variable-replacer.js';

@Injectable()
export class PromptBuilder {
  /**
   * PromptItem[] 템플릿 + 컨텍스트 → LLM에 보낼 ChatMessage[] 조립
   * RisuAI의 promptTemplate 순서를 그대로 따름
   */
  build(items: PromptItem[], ctx: PromptContext): ChatMessage[] {
    const messages: ChatMessage[] = [];
    const vars = {
      userName: ctx.userName,
      characterName: ctx.characterName,
      characterDescription: ctx.characterDescription,
    };

    for (const item of items) {
      switch (item.type) {
        // ── 텍스트 직접 삽입 ──
        case 'plain':
        case 'jailbreak':
        case 'cot': {
          const text = replaceVariables(item.text, vars);
          if (text.trim()) {
            messages.push({
              role: this.mapRole(item.role),
              content: text,
            });
          }
          break;
        }

        // ── 캐릭터 설명 삽입 ──
        case 'description': {
          const desc = replaceVariables(
            item.innerFormat
              ? item.innerFormat.replace(/\{\{slot\}\}/gi, ctx.characterDescription)
              : ctx.characterDescription,
            vars,
          );
          if (desc.trim()) {
            messages.push({ role: 'system', content: desc });
          }
          break;
        }

        // ── 유저 페르소나 삽입 ──
        case 'persona': {
          const persona = ctx.userDescription
            ? replaceVariables(
                item.innerFormat
                  ? item.innerFormat.replace(/\{\{slot\}\}/gi, ctx.userDescription)
                  : `[User: ${ctx.userName}]\n${ctx.userDescription}`,
                vars,
              )
            : '';
          if (persona.trim()) {
            messages.push({ role: 'system', content: persona });
          }
          break;
        }

        // ── 로어북 삽입 ──
        case 'lorebook': {
          if (ctx.lorebookEntries.length > 0) {
            const lore = ctx.lorebookEntries.join('\n\n');
            const content = item.innerFormat
              ? item.innerFormat.replace(/\{\{slot\}\}/gi, lore)
              : lore;
            messages.push({
              role: 'system',
              content: replaceVariables(content, vars),
            });
          }
          break;
        }

        // ── 대화 히스토리 삽입 ──
        case 'chat': {
          const history = ctx.chatHistory;
          const start = item.rangeStart;
          const end = item.rangeEnd === 'end' ? history.length : item.rangeEnd;
          const slice = history.slice(start, end);

          for (const msg of slice) {
            messages.push({
              role: msg.role === 'user' ? 'user' : 'assistant',
              content: replaceVariables(msg.content, vars),
            });
          }
          break;
        }

        // ── 메모리 삽입 ──
        case 'memory': {
          if (ctx.memory.trim()) {
            const content = item.innerFormat
              ? item.innerFormat.replace(/\{\{slot\}\}/gi, ctx.memory)
              : ctx.memory;
            messages.push({
              role: 'system',
              content: replaceVariables(content, vars),
            });
          }
          break;
        }

        // ── 작가 노트 삽입 ──
        case 'authornote': {
          const note = ctx.authorNote || item.defaultText || '';
          if (note.trim()) {
            const content = item.innerFormat
              ? item.innerFormat.replace(/\{\{slot\}\}/gi, note)
              : note;
            messages.push({
              role: 'system',
              content: replaceVariables(content, vars),
            });
          }
          break;
        }

        // ── 최종 삽입 프롬프트 (모든 프롬프트 이후 배치 마커) ──
        case 'postEverything': {
          // postEverything은 다른 모든 프롬프트가 처리된 후의 위치를 표시
          // innerFormat이 있으면 삽입, 없으면 위치 마커로만 사용
          if (item.innerFormat?.trim()) {
            messages.push({
              role: 'system',
              content: replaceVariables(item.innerFormat, vars),
            });
          }
          break;
        }

        default:
          break;
      }
    }

    return messages;
  }

  /** RisuAI role → OpenAI role 변환 */
  private mapRole(role: string): 'system' | 'user' | 'assistant' {
    if (role === 'bot') return 'assistant';
    if (role === 'user') return 'user';
    return 'system';
  }
}
