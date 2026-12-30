// CK-188: SITES.md, the list of what differs between the two sites (backlogkit's "Public vs private" page reads it), made
// from the code so it can't go stale. Each difference has one line in the owner's words, written where it is made:
//   @site <id> <private|public|different>: <the line>     only on the private site / only on the public one / different on each
// and every name src/gate.ts hands out, and every place that asks which site it is, has a comment naming what it is about,
// right after the question (PRIVATE_SITE /* @site <id>, <id> */) or at the end of the gate name's line.
// The list is in the ids' order, and each line ends with its id: backlogkit puts it under the id's first word ("Slate"), so
// an id starts with the part of the site it is about. A place without its comment, an id
// without a line, or a SITES.md that is not what this writes fails the check: fix those, never the check.
// The lines name private things: they are comments, so no build has them, and the public build's scan looks for them.
// Usage: npx tsx scripts/sites.ts (writes SITES.md) · --check (inside `npm run check-version`, so in the full check and CI)

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ADDRESSES = { Private: 'https://gauntlet-home.vercel.app/calendar', Public: 'https://hoops-calendar.vercel.app' };
const HEADINGS = { private: 'Only on the private site', public: 'Only on the public site', different: 'Different on each site' };
export type Kind = keyof typeof HEADINGS;
export interface Line {
  id: string;
  kind: Kind;
  text: string;
  file: string;
}
/** A file's path ("/"-separated) and its text. */
export type Files = Record<string, string>;

const GATE = 'src/gate.ts';
/** The gate's question itself, not a difference: each place that asks it has its own comment. */
const QUESTION = 'PRIVATE_SITE';
/** Where a line may stand but the question is answered, not asked. */
const ANSWERS = /^src\/(gate(\.public)?\.tsx?|private\/.*|public\/.*|data\/siteKey\.ts)$/;

/** Everything that can ask which site it is: the app, the server function and what builds the sites. */
export function readFiles(): Files {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  return Object.fromEntries([...walk('src'), ...walk('api'), 'vite.config.ts', 'scripts/build.ts', 'scripts/site.ts'].map((f) => [f, readFileSync(f, 'utf8').replaceAll('\r\n', '\n')]));
}

/** Every "@site <id> <kind>: <line>" of the files. */
export const linesOf = (files: Files): Line[] =>
  Object.entries(files).flatMap(([file, text]) => [...text.matchAll(/@site ([\w-]+) (private|public|different): (.+?)[ \t]*(?:\*\/|$)/gm)].map((m) => ({ id: m[1]!, kind: m[2] as Kind, text: m[3]!, file })));

/** The ids named by the comment right at `after`; undefined: there is none. */
function idsAt(after: string): string[] | undefined {
  const m = /^[ \t]*(?:\/\*|\/\/) @site ([\w-]+(?:, [\w-]+)*)(?: \*\/|$| (?:private|public|different): )/m.exec(after);
  return m?.index === 0 ? m[1]!.split(', ') : undefined;
}

/** Each place that asks which site it is, or that the gate hands out: its line number, what it is, the ids its comment names. */
export function placesOf(file: string, text: string): { line: number; what: string; ids?: string[] }[] {
  if (file !== GATE && ANSWERS.test(file)) return [];
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: ReturnType<typeof placesOf> = [];
  const add = (node: ts.Node, what: string, after: string) => out.push({ line: src.getLineAndCharacterOfPosition(node.getStart()).line + 1, what, ids: idsAt(after) });
  const visit = (node: ts.Node): void => {
    if (file === GATE) {
      if (ts.isExportSpecifier(node) && node.name.text !== QUESTION) add(node, `the gate's ${node.name.text}`, text.slice(node.end).replace(/^,/, ''));
    } else if (ts.isImportSpecifier(node) || ts.isExportSpecifier(node)) {
      // under another name, or passed on, its questions could not be found
      if ((node.propertyName ?? node.name).text === QUESTION && (node.propertyName || ts.isExportSpecifier(node))) add(node, `${QUESTION} under another name or passed on`, '');
      return;
    } else if (ts.isIdentifier(node) && node.text === QUESTION) add(node, `asks ${QUESTION}`, text.slice(node.end));
    else if (ts.isBinaryExpression(node) && /^[!=]==?$/.test(node.operatorToken.getText()) && ts.isStringLiteral(node.right) && /^(private|public)$/.test(node.right.text)) add(node, `asks ${node.getText()}`, text.slice(node.end));
    ts.forEachChild(node, visit);
  };
  visit(src);
  return out;
}

/** What is wrong with the lines (empty: nothing). */
export function siteProblems(files: Files): string[] {
  const lines = linesOf(files);
  const known = new Set(lines.map((l) => l.id));
  const used = new Set<string>();
  const out: string[] = [];
  for (const [file, text] of Object.entries(files))
    for (const { line, what, ids } of placesOf(file, text)) {
      if (!ids) out.push(`${file}:${line} ${what}: no "@site <id>" comment right after it saying what differs`);
      for (const id of ids ?? []) {
        used.add(id);
        if (!known.has(id)) out.push(`${file}:${line} names "${id}", which has no line ("@site ${id} private|public|different: …")`);
      }
    }
  lines.forEach((l, i) => {
    if (lines.findIndex((x) => x.id === l.id) !== i) out.push(`${l.file}: "${l.id}" has two lines`);
    if (!used.has(l.id)) out.push(`${l.file}: nothing asks about "${l.id}" any more: take its line out`);
  });
  return out;
}

/** SITES.md, in the format backlogkit reads. */
export function sitesMd(lines: Line[]): string {
  const list = (kind: Kind) => lines.filter((l) => l.kind === kind).sort((a, b) => (a.id < b.id ? -1 : 1)).map((l) => `- ${l.text} [id: ${l.id}]`);
  return [
    ...Object.entries(ADDRESSES).map(([name, url]) => `${name}: ${url}`),
    ...(Object.keys(HEADINGS) as Kind[]).flatMap((kind) => ['', `## ${HEADINGS[kind]}`, ...(list(kind).length ? list(kind) : ['- nothing'])]),
    '',
  ].join('\n');
}

/** Everything the check finds: the lines' problems, or a SITES.md that is not what they make. */
export function checkSites(files = readFiles(), written = readFileSync('SITES.md', 'utf8')): string[] {
  const problems = siteProblems(files);
  return problems.length || written.replaceAll('\r\n', '\n') === sitesMd(linesOf(files)) ? problems : ['SITES.md is not what the code says: npx tsx scripts/sites.ts writes it'];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = readFiles();
  const problems = process.argv.includes('--check') ? checkSites(files) : siteProblems(files);
  for (const p of problems) console.error(`[sites] ${p}`);
  if (problems.length) process.exit(1);
  if (!process.argv.includes('--check')) writeFileSync('SITES.md', sitesMd(linesOf(files)));
  console.log(`[sites] SITES.md: ${linesOf(files).length} differences between the two sites`);
}
