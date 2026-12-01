/**
 * Minimal, dependency-free HTML table reader for MediaWiki output: returns every <table> as a
 * grid of cell texts with rowspan / colspan expanded. Nested tables are read separately.
 */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#160": " ", "#39": "'" };

function decode(s: string): string {
  return s
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (ENTITIES[e.toLowerCase()] !== undefined) return ENTITIES[e.toLowerCase()];
      if (e[0] === "#") {
        const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function cellText(html: string): string {
  return decode(
    html
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<sup[^>]*class="[^"]*reference[^"]*"[\s\S]*?<\/sup>/gi, "")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, "")
  ).replace(/\[\w+\]/g, "").trim();
}

type RawCell = { text: string; rs: number; cs: number };

export function parseTables(html: string): string[][][] {
  const tables: string[][][] = [];
  const stack: { rows: RawCell[][]; row: RawCell[] | null }[] = [];
  const tagRe = /<(\/?)(table|tr|td|th)\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  let cellStart = -1;
  let cellAttrs = "";

  while ((m = tagRe.exec(html))) {
    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();
    const top = stack[stack.length - 1];

    if (tag === "table" && !closing) {
      stack.push({ rows: [], row: null });
      cellStart = -1;
    } else if (tag === "table" && closing) {
      const t = stack.pop();
      if (t) tables.push(expand(t.rows));
      cellStart = -1;
    } else if (!top) {
      continue;
    } else if (tag === "tr" && !closing) {
      top.row = [];
    } else if (tag === "tr" && closing) {
      if (top.row) top.rows.push(top.row);
      top.row = null;
    } else if ((tag === "td" || tag === "th") && !closing) {
      cellStart = tagRe.lastIndex;
      cellAttrs = m[3];
    } else if ((tag === "td" || tag === "th") && closing && cellStart >= 0 && top.row) {
      const num = (name: string) => {
        const a = new RegExp(`${name}\\s*=\\s*"?(\\d+)`, "i").exec(cellAttrs);
        return a ? Math.max(1, parseInt(a[1], 10)) : 1;
      };
      top.row.push({ text: cellText(html.slice(cellStart, m.index)), rs: num("rowspan"), cs: num("colspan") });
      cellStart = -1;
    }
  }
  return tables;
}

function expand(rows: RawCell[][]): string[][] {
  const grid: string[][] = [];
  const pending = new Map<number, { text: string; left: number }>();
  for (const row of rows) {
    const out: string[] = [];
    let col = 0;
    let i = 0;
    while (i < row.length || pending.has(col)) {
      const p = pending.get(col);
      if (p) {
        out.push(p.text);
        if (p.left > 1) pending.set(col, { text: p.text, left: p.left - 1 });
        else pending.delete(col);
        col += 1;
        continue;
      }
      const c = row[i++];
      for (let k = 0; k < c.cs; k++) {
        out.push(c.text);
        if (c.rs > 1) pending.set(col, { text: c.text, left: c.rs - 1 });
        col += 1;
      }
    }
    grid.push(out);
  }
  return grid;
}
