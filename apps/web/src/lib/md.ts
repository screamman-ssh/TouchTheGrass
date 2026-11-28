/** Enough Markdown for PRIVACY.md: headings, paragraphs, lists, links and bold. */
export function mdToHtml(src: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = (s: string) =>
    esc(s)
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const blocks = src.replace(/\r\n/g, '\n').trim().split(/\n\n+/);
  const out: string[] = [];
  for (const block of blocks) {
    const h = /^(#{1,3})\s+(.+)$/.exec(block);
    if (h && !block.includes('\n')) {
      const tag = `h${h[1].length}`;
      out.push(`<${tag}>${inline(h[2])}</${tag}>`);
      continue;
    }
    const lines = block.split('\n');
    if (lines.every((l) => /^[-*]\s+/.test(l))) {
      out.push('<ul>' + lines.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('') + '</ul>');
      continue;
    }
    out.push(`<p>${lines.map(inline).join('<br />')}</p>`);
  }
  return out.join('\n');
}
