// И УЕ 203-2022 бойынша рәсімдеу көмекшілері: A4, 30/10/20/20 мм, Times New Roman 14, азат жол 1,25 см.
const fs = require('node:fs');
const path = require('node:path');
const d = require('docx');

const MM = 56.7; // 1 мм = 56.7 twip
const FONT = 'Times New Roman';
const MONO = 'Courier New';
const BODY = 28; // 14 pt (жарты пункт)
const TABLE = 24; // 12 pt
const CODE = 20; // 10 pt
const INDENT = Math.round(12.5 * MM); // 1,25 см

const counters = { fig: 0, table: 0, listing: 0 };
const headings = []; // мазмұн үшін: { level, text }
let appendixPrefix = null; // қосымшада нөмірлеу: «А.1-сурет»
function setAppendix(letter) {
  appendixPrefix = letter;
  counters.fig = 0;
  counters.table = 0;
  counters.listing = 0;
}
const num = (kind) => {
  counters[kind] += 1;
  return appendixPrefix ? `${appendixPrefix}.${counters[kind]}` : String(counters[kind]);
};

// Мәтіндегі **қалың** және `код` белгілерін жүгіртпелерге бөлу
function runs(text, opts = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m;
  const size = opts.size || BODY;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new d.TextRun({ text: text.slice(last, m.index), font: FONT, size, ...opts.run }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new d.TextRun({ text: t.slice(2, -2), bold: true, font: FONT, size, ...opts.run }));
    else out.push(new d.TextRun({ text: t.slice(1, -1), font: MONO, size: size - 2, ...opts.run }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new d.TextRun({ text: text.slice(last), font: FONT, size, ...opts.run }));
  return out;
}

const p = (text, o = {}) =>
  new d.Paragraph({
    children: runs(text, o),
    alignment: o.align || d.AlignmentType.JUSTIFIED,
    indent: o.noIndent ? undefined : { firstLine: INDENT },
    spacing: { line: 240, before: 0, after: 0 },
    keepNext: o.keepNext,
  });

const blank = () => new d.Paragraph({ children: [new d.TextRun({ text: '', font: FONT, size: BODY })], spacing: { line: 240 } });

// Құрылымдық элемент немесе бөлім тақырыбы: жаңа беттен, бас әріппен, ортада
const h1 = (text) => {
  headings.push({ level: 1, text: text.toUpperCase() });
  return new d.Paragraph({
    heading: d.HeadingLevel.HEADING_1,
    children: [new d.TextRun({ text: text.toUpperCase(), bold: true, font: FONT, size: BODY })],
    alignment: d.AlignmentType.CENTER,
    pageBreakBefore: true,
    spacing: { before: 0, after: 280, line: 240 },
    keepNext: true,
  });
};

const h2 = (text) => {
  headings.push({ level: 2, text });
  return new d.Paragraph({
    heading: d.HeadingLevel.HEADING_2,
    children: [new d.TextRun({ text, bold: true, font: FONT, size: BODY })],
    indent: { firstLine: INDENT },
    spacing: { before: 280, after: 140, line: 240 },
    keepNext: true,
  });
};

const bullets = (items) =>
  items.map(
    (t) =>
      new d.Paragraph({
        children: [new d.TextRun({ text: '– ', font: FONT, size: BODY }), ...runs(t)],
        alignment: d.AlignmentType.JUSTIFIED,
        indent: { firstLine: INDENT },
        spacing: { line: 240 },
      })
  );

const numbered = (items) =>
  items.map(
    (t, i) =>
      new d.Paragraph({
        children: [new d.TextRun({ text: `${i + 1}) `, font: FONT, size: BODY }), ...runs(t)],
        alignment: d.AlignmentType.JUSTIFIED,
        indent: { firstLine: INDENT },
        spacing: { line: 240 },
      })
  );

const TABLE_W = Math.round((210 - 30 - 10) * MM); // мәтін аймағының ені

// Кесте: «N-кесте – Атауы» жоғарыда, сол жақта
function table(title, header, rows, widths) {
  const n = num('table');
  const total = widths.reduce((a, b) => a + b, 0);
  const cols = widths.map((w) => Math.round((w / total) * TABLE_W));
  cols[cols.length - 1] += TABLE_W - cols.reduce((a, b) => a + b, 0);
  const border = { style: d.BorderStyle.SINGLE, size: 4, color: '000000' };
  const borders = { top: border, bottom: border, left: border, right: border };
  const cell = (text, i, bold) =>
    new d.TableCell({
      width: { size: cols[i], type: d.WidthType.DXA },
      borders,
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: String(text)
        .split('\n')
        .map((line) => new d.Paragraph({ children: runs(line, { size: TABLE, run: bold ? { bold: true } : {} }), spacing: { line: 240 } })),
    });
  return [
    new d.Paragraph({
      children: runs(`${n}-кесте – ${title}`),
      spacing: { before: 200, after: 60, line: 240 },
      keepNext: true,
    }),
    new d.Table({
      width: { size: TABLE_W, type: d.WidthType.DXA },
      columnWidths: cols,
      rows: [
        new d.TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, i, true)) }),
        ...rows.map((r) => new d.TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, false)) })),
      ],
    }),
    new d.Paragraph({ children: [], spacing: { after: 120 } }),
  ];
}

// Сурет: «N-сурет – Атауы» астында, ортада
function figure(file, title, widthMm = 160) {
  const n = num('fig');
  const buf = fs.readFileSync(file);
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const px = Math.round((widthMm / 25.4) * 96);
  return [
    new d.Paragraph({
      alignment: d.AlignmentType.CENTER,
      spacing: { before: 200, line: 240 },
      keepNext: true,
      children: [new d.ImageRun({ type: 'png', data: buf, transformation: { width: px, height: Math.round((px * h) / w) } })],
    }),
    new d.Paragraph({
      alignment: d.AlignmentType.CENTER,
      spacing: { before: 120, after: 200, line: 240 },
      children: runs(`${n}-сурет – ${title}`),
    }),
  ];
}

// Листинг: «N-листинг – Атауы», 10 pt моноширинді
function listing(title, code) {
  const n = num('listing');
  return [
    new d.Paragraph({ children: runs(`${n}-листинг – ${title}`), spacing: { before: 200, after: 60, line: 240 }, keepNext: true }),
    ...code
      .replace(/\t/g, '  ')
      .split('\n')
      .map(
        (line, i, arr) =>
          new d.Paragraph({
            children: [new d.TextRun({ text: line || ' ', font: MONO, size: CODE })],
            spacing: { line: 240 },
            keepNext: i < arr.length - 1,
            shading: { type: d.ShadingType.CLEAR, fill: 'F2F2F2', color: 'auto' },
          })
      ),
    new d.Paragraph({ children: [], spacing: { after: 120 } }),
  ];
}

// Бастапқы кодтан белгіленген жолдарды алу
function snippet(file, from, to) {
  const lines = fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8').split('\n');
  return lines.slice(from - 1, to).join('\n');
}

const pageBreak = () => new d.Paragraph({ children: [new d.PageBreak()] });

module.exports = { headings, d, MM, FONT, BODY, TABLE, INDENT, runs, p, blank, h1, h2, bullets, numbered, table, figure, listing, snippet, pageBreak, setAppendix, counters };

// Файлдан startStr бар жолдан бастап n жол
function snippetFind(file, startStr, n) {
  const lines = fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8').split('\n');
  const i = lines.findIndex((l) => l.includes(startStr));
  if (i < 0) throw new Error(`snippet табылмады: ${file}: ${startStr}`);
  return lines.slice(i, i + n).join('\n');
}
module.exports.snippetFind = snippetFind;
