// CK-174: the browser suite runs in full at the owner's size (desktop-xl); the second size (desktop, 1280 px) runs only
// the tests with "@size" in their title. So a test that checks a size must carry the tag, or it is silently never run at 1280.

import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/** Words of a size, a position or a picture comparison. */
const SIZE = /boundingBox|getBoundingClientRect|scrollWidth|scrollHeight|clientWidth|clientHeight|toHaveScreenshot|[vV]iewport/;
/** A spec, or a describe, that skips every project but the owner's size never runs at 1280: no tag needed. */
const ownerSizeOnly = (block: ts.Node, file: ts.SourceFile) =>
  (ts.isSourceFile(block) || ts.isBlock(block)) &&
  block.statements.some((s) => {
    const text = s.getText(file);
    return /^test\.beforeEach\(/.test(text) && /project\.name !== 'desktop-xl'/.test(text) && !/&&/.test(text);
  });
/** A test that sets the whole window itself is the same at both sizes. */
const OWN_WINDOW = /setViewportSize\((?!\{ width: page\.viewportSize)|newContext\(\{ viewport: \{/;

interface Found { title: string; line: number }

/** The tests of a spec whose own body has a size word in an expectation and no tag (`tests`), and whether the spec has such words but no tag at all (`spec`). */
function untagged(source: string): { tests: Found[]; spec: boolean } {
  const file = ts.createSourceFile('x.ts', source, ts.ScriptTarget.Latest, true);
  const tests: Found[] = [];
  let sizes = false;
  const measures = (node: ts.Node): boolean => {
    if (ts.isExpressionStatement(node) && /\bexpect\b/.test(node.getText(file)) && !/=> \{\n/.test(node.getText(file)) && SIZE.test(node.getText(file))) return true;
    return ts.forEachChild(node, (c) => measures(c) || undefined) ?? false;
  };
  const visit = (node: ts.Node) => {
    if (ownerSizeOnly(node, file)) return;
    if (ts.isCallExpression(node) && /^(test|plain)$/.test(node.expression.getText(file)) && node.arguments.length >= 2 && (ts.isStringLiteralLike(node.arguments[0]!) || ts.isTemplateExpression(node.arguments[0]!))) {
      const title = node.arguments[0]!.getText(file);
      const body = node.arguments.at(-1)!;
      if (measures(body)) {
        sizes = true;
        const text = body.getText(file);
        if (!title.includes('@size') && !OWN_WINDOW.test(text) && !/project\.name !== 'desktop-xl'/.test(text)) tests.push({ title, line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1 });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return { tests, spec: sizes && !source.includes('@size') };
}

describe('@size tags', () => {
  const spec = (title: string, line: string, head = '') => `${head}\ntest(${title}, async ({ page }) => {\n  ${line}\n});\n`;
  it('a size check without the tag is found; tagged, own-window and owner-size-only ones are not', () => {
    const line = 'expect((await page.locator("a").boundingBox())!.width).toBe(3);';
    expect(untagged(spec("'wide'", line)).tests).toEqual([{ title: "'wide'", line: 2 }]);
    expect(untagged(spec("'wide'", line)).spec).toBe(true);
    expect(untagged(spec("'wide @size'", line))).toEqual({ tests: [], spec: false });
    expect(untagged(spec("'words'", "await expect(page.locator('a')).toHaveText('x');"))).toEqual({ tests: [], spec: false });
    expect(untagged(spec('`wide ${n}`', "await expect(page).toHaveScreenshot('x.png');")).tests).toHaveLength(1);
    expect(untagged(spec("'own'", `await page.setViewportSize({ width: 1920, height: 900 });\n  ${line}`)).tests).toEqual([]);
    expect(untagged(spec("'xl'", line, "test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));"))).toEqual({ tests: [], spec: false });
  });

  it('every spec that checks a size has its @size tests', () => {
    const bad = readdirSync('e2e')
      .filter((f) => f.endsWith('.spec.ts') && f !== 'perf.spec.ts')
      .flatMap((f) => {
        const { tests, spec: whole } = untagged(readFileSync(`e2e/${f}`, 'utf8'));
        return [...tests.map((t) => `${f}:${t.line} ${t.title}: add @size to the title`), ...(whole ? [`${f}: checks sizes, no @size test`] : [])];
      });
    expect(bad).toEqual([]);
  });

  it('the 1280 px project picks by the tag, the owner\'s size runs everything', () => {
    const config = readFileSync('playwright.config.ts', 'utf8');
    expect(config).toMatch(/\{ name: 'desktop', grep: \/@size\//);
    expect(config).toMatch(/\{ name: 'desktop-xl', testIgnore/);
  });

  it('a test that runs at 1280 only carries the tag (without it, it would run nowhere)', () => {
    const lost: string[] = [];
    for (const f of readdirSync('e2e').filter((n) => n.endsWith('.spec.ts'))) {
      const src = readFileSync(`e2e/${f}`, 'utf8');
      if (/project\.name !== 'desktop',/.test(src) && !src.includes('@size')) lost.push(f);
    }
    expect(lost).toEqual([]);
  });
});
