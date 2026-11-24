// Maps generated HTML lines back to block ids. Block/code two-way
// highlighting uses this so the canvas, outline and code panel all
// talk about the same element.

export interface CodeRange {
  id: string;
  start: number;
  end: number;
}

const ID_ATTR = /data-wb-id="([A-Za-z0-9_-]+)"/;

function indentOf(line: string): number {
  return (line.match(/^\s*/) ?? [""])[0].length;
}

export function mapHtmlRanges(html: string): CodeRange[] {
  const lines = html.split("\n");
  const ranges: CodeRange[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const match = ID_ATTR.exec(lines[index]);
    if (!match) continue;
    const id = match[1];
    const indent = indentOf(lines[index]);
    let end = index;

    // A one-line leaf (or self-closing tag) ends on its own line.
    if (!/\/>\s*$/.test(lines[index])) {
      let hasChildren = false;
      for (let next = index + 1; next < lines.length; next += 1) {
        const text = lines[next].trim();
        const nextIndent = indentOf(lines[next]);
        if (!text) continue;

        if (nextIndent === indent && text.startsWith("</")) {
          end = next;
          break;
        }
        if (nextIndent <= indent) {
          end = hasChildren ? next - 1 : index;
          break;
        }
        hasChildren = true;
        end = next;
      }
    }

    ranges.push({ id, start: index, end });
  }

  return ranges;
}

/** The innermost block covering a line, used for code → canvas hover. */
export function blockAtLine(ranges: CodeRange[], line: number): string | null {
  const hits = ranges.filter((range) => line >= range.start && line <= range.end);
  if (hits.length === 0) return null;
  hits.sort((a, b) => a.end - a.start - (b.end - b.start));
  return hits[0].id;
}

export function rangeForBlock(ranges: CodeRange[], id: string | null): CodeRange | null {
  if (!id) return null;
  return ranges.find((range) => range.id === id) ?? null;
}
