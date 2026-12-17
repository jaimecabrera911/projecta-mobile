// Parser mínimo del HTML que produce el editor (p, br, strong/b, em/i, u, ul, ol, li, a, span).
// Construye un árbol de datos, nunca inyecta HTML: cualquier etiqueta desconocida se aplana a su texto.
export type RichNode = string | { tag: string; href?: string; children: RichNode[] };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

const VOID = new Set(['br']);
const SAFE_HREF = /^(https?:\/\/|mailto:)/i;

export function parseRichHtml(html: string): RichNode[] {
  const root: { tag: string; children: RichNode[] } = { tag: 'root', children: [] };
  const stack = [root];
  const re = /<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const top = stack[stack.length - 1];
    if (m[4] !== undefined) {
      top.children.push(decode(m[4]));
      continue;
    }
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (closing) {
      const at = stack.map((n) => n.tag).lastIndexOf(tag);
      if (at > 0) stack.length = at;
    } else if (VOID.has(tag)) {
      top.children.push({ tag, children: [] });
    } else {
      const href = /href\s*=\s*"([^"]*)"/i.exec(m[3])?.[1];
      const node = { tag, href: href && SAFE_HREF.test(decode(href)) ? decode(href) : undefined, children: [] as RichNode[] };
      top.children.push(node);
      stack.push(node);
    }
  }
  return root.children;
}
