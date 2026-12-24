/* Tiny inline markup for lesson text. It renders to elements (never innerHTML),
   so content can't inject HTML or script no matter what it contains.

     **bold**   *italic*   `code`
     {good|text}  {bad|text}  {mark|text}  {dim|text}     (terminal colours)
*/
export type SpanKind = 'text' | 'b' | 'i' | 'code' | 'good' | 'bad' | 'mark' | 'dim';
export interface Span { k: SpanKind; v: string }

const RE = /\*\*(.+?)\*\*|`([^`]+)`|\*(.+?)\*|\{(good|bad|mark|dim)\|([^}]*)\}/g;

export function parse(src: string): Span[] {
  const out: Span[] = [];
  let last = 0;
  for (const m of src.matchAll(RE)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ k: 'text', v: src.slice(last, at) });
    if (m[1] !== undefined) out.push({ k: 'b', v: m[1] });
    else if (m[2] !== undefined) out.push({ k: 'code', v: m[2] });
    else if (m[3] !== undefined) out.push({ k: 'i', v: m[3] });
    else out.push({ k: m[4] as SpanKind, v: m[5] });
    last = at + m[0].length;
  }
  if (last < src.length) out.push({ k: 'text', v: src.slice(last) });
  return out;
}
