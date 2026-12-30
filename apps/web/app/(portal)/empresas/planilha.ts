import { unzipSync, strFromU8 } from 'fflate';
export async function planilha(file: File) {
  if (file.size > 1000000) throw Error();
  let rows: string[][] = [];
  if (file.name.toLowerCase().endsWith('.csv'))
    rows = (await file.text())
      .trim()
      .split(/\r?\n/)
      .map((r) => r.split(';').map((s) => s.trim().replace(/^"|"$/g, '')));
  else {
    let size = 0;
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter(f) {
        if (
          !['xl/worksheets/sheet1.xml', 'xl/sharedStrings.xml'].includes(f.name)
        )
          return false;
        size += f.originalSize;
        if (size > 3000000) throw Error();
        return true;
      },
    });
    function xml(path: string, tag: string) {
      const s = strFromU8(files[path]);
      if (s.includes('<!DOCTYPE')) throw Error();
      return Array.from(
        new DOMParser()
          .parseFromString(s, 'application/xml')
          .getElementsByTagName(tag),
      );
    }
    const strings = files['xl/sharedStrings.xml']
      ? xml('xl/sharedStrings.xml', 'si').map((n) => n.textContent)
      : [];
    rows = xml('xl/worksheets/sheet1.xml', 'row').map((r) => {
      const row: string[] = [];
      for (const c of Array.from(r.getElementsByTagName('c'))) {
        const i = (c.getAttribute('r') || 'A').charCodeAt(0) - 65;
        const v = c.textContent || '';
        row[i] = c.getAttribute('t') === 's' ? strings[Number(v)] || '' : v;
      }
      return row;
    });
  }
  const keys = rows.shift()!;
  if (rows.length > 60 || !rows.length) throw Error();
  return rows
    .filter((r) => r.some(Boolean))
    .map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] || ''])));
}
