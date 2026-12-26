import { readFile, readdir } from 'node:fs/promises';
import { marked } from 'marked';

const src = new URL('./content/', import.meta.url);
const html = new URL('./site/', import.meta.url);
const groups = JSON.parse(await readFile(new URL('chapters.json', src), 'utf8'));
const pages = groups.flatMap(group => group.pages);
const expected = new Set(pages.map(page => `${page.slug}.html`));
if (expected.size !== pages.length || !expected.has('index.html')) throw new Error('Invalid chapter list');
const seen = (await readdir(html)).filter(path => path.endsWith('.html'));
if (seen.length !== expected.size || seen.some(path => !expected.has(path))) throw new Error('HTML coverage mismatch');
for (const { slug, title } of pages) {
  const body = await readFile(new URL(`${slug}.md`, src), 'utf8');
  const output = await readFile(new URL(`${slug}.html`, html), 'utf8');
  if (!/\p{Script=Han}/u.test(title + body) || /⟪\d+⟫/.test(body)) throw new Error(`${slug}: incomplete translation`);
  if (!output.includes('<html lang="zh-CN">') || !output.includes('aria-current="page"')) throw new Error(`${slug}: missing reading navigation`);
  let code = 0;
  marked.walkTokens(marked.lexer(body), t => { if (t.type === 'code') code++; });
  if ((output.match(/<pre><code(?:\s|>)/g) ?? []).length !== code) throw new Error(`${slug}: code block rendering mismatch`);
}
console.log(`${pages.length} chapters verified.`);
