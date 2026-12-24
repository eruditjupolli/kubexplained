/* A tiny YAML line tokenizer, only for colouring the read-only manifests we display.
   It is not a YAML parser. Output renders to elements, never to innerHTML. */
export type YKind = 'space' | 'key' | 'colon' | 'dash' | 'str' | 'num' | 'bool' | 'comment';
export interface YTok { k: YKind; v: string }

const KEY_LINE = /^(\s*)(- +)?([A-Za-z0-9_./-]+)(:)(?:(\s+)(.*))?$/;
const DASH_LINE = /^(\s*)(- +)(.*)$/;

function value(v: string): YTok {
  if (/^-?\d+(\.\d+)?$/.test(v)) return { k: 'num', v };
  if (/^(true|false|null)$/.test(v)) return { k: 'bool', v };
  return { k: 'str', v };
}

export function tokenize(line: string): YTok[] {
  const out: YTok[] = [];
  const hash = line.search(/(^|\s)#/);
  const code = hash === -1 ? line : line.slice(0, hash + (line[hash] === '#' ? 0 : 1));
  const comment = hash === -1 ? '' : line.slice(hash + (line[hash] === '#' ? 0 : 1));

  const m = KEY_LINE.exec(code.trimEnd());
  if (m) {
    if (m[1]) out.push({ k: 'space', v: m[1] });
    if (m[2]) out.push({ k: 'dash', v: m[2] });
    out.push({ k: 'key', v: m[3] }, { k: 'colon', v: m[4] });
    if (m[5]) out.push({ k: 'space', v: m[5] });
    if (m[6]) out.push(value(m[6]));
  } else {
    const d = DASH_LINE.exec(code.trimEnd());
    if (d) {
      if (d[1]) out.push({ k: 'space', v: d[1] });
      out.push({ k: 'dash', v: d[2] }, value(d[3]));
    } else if (code.trim()) out.push(value(code.trimEnd()));
  }
  const trailing = code.length - code.trimEnd().length;
  if (comment) out.push({ k: 'space', v: ' '.repeat(Math.max(1, trailing)) }, { k: 'comment', v: comment });
  return out;
}
