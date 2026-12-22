// Түсіндірме жазбаны құрастыру: node build.js → report/ТЖ.docx (+ ТЖ.pdf тексеру үшін)
// Мазмұны екі өтуде жасалады: 1) PDF-ке айналдырып, тақырыптардың беттерін табу; 2) нақты бет нөмірлерімен қайта құрастыру.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const L = require('./lib');
const { d, FONT, BODY, MM } = L;
const front = require('./front');
const figures = require('./figures');

const OUT_DIR = path.resolve(__dirname, '..');
const DOCX = path.join(OUT_DIR, 'ТЖ.docx');
const TMP = path.join(__dirname, 'tmp');

function tocBlock(entries, pages) {
  return [
    new d.Paragraph({
      alignment: d.AlignmentType.CENTER,
      spacing: { after: 280, line: 240 },
      pageBreakBefore: true,
      children: [new d.TextRun({ text: 'МАЗМҰНЫ', bold: true, font: FONT, size: BODY })],
    }),
    ...entries.map(
      (e) =>
        new d.Paragraph({
          spacing: { line: 240 },
          indent: e.level === 2 ? { left: Math.round(5 * MM) } : undefined,
          tabStops: [{ type: d.TabStopType.RIGHT, position: Math.round(170 * MM) - 20, leader: d.LeaderType.DOT }],
          children: [
            new d.TextRun({ text: e.text, font: FONT, size: BODY }),
            new d.TextRun({ children: [new d.Tab()], font: FONT, size: BODY }),
            new d.TextRun({ text: String(pages[e.text] || '00'), font: FONT, size: BODY }),
          ],
        })
    ),
  ];
}

// Негізгі бөлімнің блоктары және мазмұн жазбалары
function body(fig) {
  for (const k of Object.keys(L.counters)) L.counters[k] = 0;
  L.headings.length = 0;
  L.setAppendix(null);
  const back = require('./back');
  const blocks = [
    ...front.abbreviations(),
    ...front.intro(),
    ...require('./ch1')(),
    ...require('./ch2')(fig),
    ...require('./ch3')(),
    ...require('./ch4')(fig),
    ...back.conclusion(),
    ...back.references(),
    ...back.appendices(),
  ];
  return blocks;
}

function makeDoc(tocEntries, pages, fig) {
  const blocks = body(fig);
  const footer = new d.Footer({
    children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ children: [d.PageNumber.CURRENT], font: FONT, size: BODY })] })],
  });
  const page = {
    size: { width: Math.round(210 * MM), height: Math.round(297 * MM) },
    margin: { left: Math.round(30 * MM), right: Math.round(10 * MM), top: Math.round(20 * MM), bottom: Math.round(20 * MM), footer: Math.round(10 * MM) },
  };
  return new d.Document({
    creator: 'Магистрант',
    title: front.TOPIC,
    styles: {
      default: { document: { run: { font: FONT, size: BODY }, paragraph: { spacing: { line: 240 } } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: BODY, bold: true }, paragraph: { spacing: { before: 0, after: 280 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: BODY, bold: true }, paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 1 } },
      ],
    },
    sections: [
      // Титул парағы мен тапсырма нөмірленбейді
      { properties: { page }, children: [...front.titlePage(), ...front.taskPage()] },
      { properties: { page: { ...page, pageNumbers: { start: 3 } } }, footers: { default: footer }, children: [...tocBlock(tocEntries, pages), ...blocks] },
    ],
  });
}

async function writeDocx(doc) {
  const buf = await d.Packer.toBuffer(doc);
  fs.writeFileSync(DOCX, buf);
}

function toPdf() {
  fs.mkdirSync(TMP, { recursive: true });
  execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', TMP, DOCX], { stdio: 'ignore' });
  return path.join(TMP, 'ТЖ.pdf');
}

// PDF-тің әр бетінің мәтінінен тақырып қай бетте екенін табу
function findPages(pdf, entries) {
  const text = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' });
  const pagesText = text.split('\f');
  const norm = (s) => s.replace(/\s+/g, ' ').trim().toUpperCase();
  const pages = {};
  let from = 0;
  for (const e of entries) {
    const key = norm(e.search || e.text).slice(0, 40);
    for (let i = Math.max(from, 3); i < pagesText.length; i++) {
      if (norm(pagesText[i]).includes(key)) {
        pages[e.text] = i + 1; // титул = 1-бет
        from = i;
        break;
      }
    }
  }
  return { pages, total: pagesText.filter((t) => t.trim()).length };
}

async function main() {
  const fig = figures.all();
  body(fig);
  const entries = L.headings.map((h) => ({ ...h }));
  await writeDocx(makeDoc(entries, {}, fig));
  const first = findPages(toPdf(), entries);
  await writeDocx(makeDoc(entries, first.pages, fig));
  const pdf = toPdf();
  const second = findPages(pdf, entries);
  const mismatch = entries.filter((e) => first.pages[e.text] !== second.pages[e.text]);
  if (mismatch.length) await writeDocx(makeDoc(entries, second.pages, fig)), toPdf();
  fs.copyFileSync(path.join(TMP, 'ТЖ.pdf'), path.join(OUT_DIR, 'ТЖ.pdf'));
  console.log(`ТЖ.docx дайын: ${second.total} бет; мазмұн жазбалары: ${entries.length}`);
  for (const e of entries) console.log(`${String(second.pages[e.text] || '?').padStart(3)}  ${e.level === 2 ? '  ' : ''}${e.text}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
