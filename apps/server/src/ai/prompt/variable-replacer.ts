/** RisuAI 호환 변수 치환 — {{user}}, {{char}} 등 */
export function replaceVariables(
  text: string,
  vars: { userName: string; characterName: string; characterDescription: string },
): string {
  if (!text) return '';

  return text
    .replace(/\{\{user\}\}/gi, vars.userName)
    .replace(/\{\{char\}\}/gi, vars.characterName)
    .replace(/\{\{description\}\}/gi, vars.characterDescription)
    .replace(/\{\{personality\}\}/gi, '')
    .replace(/\{\{scenario\}\}/gi, '')
    .replace(/\{\{persona\}\}/gi, vars.userName)
    .replace(/\{\{mesExamples?\}\}/gi, '');
}
