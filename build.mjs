import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { marked, Renderer } from 'marked';

const base = new URL('./', import.meta.url);
const source = new URL('content/', base);
const output = new URL('site/', base);
const read = url => readFile(url, 'utf8');
const groups = JSON.parse(await read(new URL('chapters.json', source)));
const chapters = groups.flatMap((group, groupIndex) =>
  group.pages.map(page => ({ ...page, group, groupIndex })));
const pagesBySlug = new Map(chapters.map(page => [page.slug, page]));
const links = [];
const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const file = slug => `${slug}.html`;

function localHref(href, page) {
  if (href.startsWith('#')) {
    links.push({ page, target: page.slug, id: href.slice(1) });
    return href;
  }
  const match = href.match(/^(?:https:\/\/omp\.sh)?\/docs(?:\/([\w-]+))?(?:(#[^\s]+))?$/);
  if (!match) return href.startsWith('/') && !href.startsWith('//') ? `https://omp.sh${href}` : href;
  const target = match[1] || 'index';
  links.push({ page, target, id: match[2]?.slice(1) });
  return `${file(target)}${match[2] || ''}`;
}

function renderArticle(markdown, page) {
  const renderer = new Renderer();
  let headingIndex = 0;
  page.ids = new Set();
  renderer.heading = function ({ depth, tokens }) {
    const html = this.parser.parseInline(tokens);
    if (depth < 2 || depth > 4) return `<h${depth}>${html}</h${depth}>\n`;
    const original = page.headings[headingIndex++];
    if (!original || original[0] !== depth) throw new Error(`${page.slug}: heading level mismatch`);
    const id = original[1];
    page.ids.add(id);
    return `<h${depth} id="${escape(id)}">${html}</h${depth}>\n`;
  };
  renderer.link = function (token) {
    return Renderer.prototype.link.call(this, { ...token, href: localHref(token.href, page) });
  };
  renderer.table = function (token) {
    return `<div class="table-wrap" tabindex="0">${Renderer.prototype.table.call(this, token)}</div>\n`;
  };
  const html = marked.parse(markdown, { renderer, gfm: true });
  if (headingIndex !== page.headings.length) throw new Error(`${page.slug}: missing headings`);
  return html;
}

const icon = {
  github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.06c-3.12.68-3.77-1.33-3.77-1.33-.51-1.3-1.25-1.64-1.25-1.64-1.02-.7.07-.69.07-.69 1.13.08 1.72 1.15 1.72 1.15 1 1.72 2.62 1.22 3.26.94.1-.73.4-1.22.71-1.5-2.49-.29-5.1-1.25-5.1-5.54 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.95 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.13-1.45 3.07-1.15 3.07-1.15.61 1.53.23 2.67.11 2.95.72.78 1.15 1.78 1.15 3 0 4.3-2.61 5.25-5.11 5.53.4.35.76 1.03.76 2.08v3.06c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .9Z"/></svg>',
  discord: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6 5 7a20 20 0 0 0-3 11l5 2 1-2m8-12 3 1a20 20 0 0 1 3 11l-5 2-1-2M6 17c4 2 8 2 12 0M8 7c2-1 6-1 8 0"/><circle cx="8.5" cy="13" r="1"/><circle cx="15.5" cy="13" r="1"/></svg>',
};

function contentsList(page) {
  return `<nav class="contents-groups" aria-label="文档">${groups.map((group, i) => `<details${group === page.group ? ' open' : ''}>
<summary><span class="roman" aria-hidden="true">${roman[i]}</span><span>${escape(group.title)}</span></summary>
<ul>${group.pages.map(p => `<li><a href="${file(p.slug)}"${p.slug === page.slug ? ' aria-current="page"' : ''}>${escape(p.title)}</a></li>`).join('')}</ul>
</details>`).join('')}</nav>`;
}

function renderPage(page, i, article) {
  const previous = chapters[i - 1];
  const next = chapters[i + 1];
  const title = escape(page.title);
  const contents = contentsList(page);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escape(page.description || page.lede || '')}">
<title>${page.slug === 'index' ? '文档 — omp' : `${title} — omp 文档`}</title>
<link rel="stylesheet" href="paper.css">
<script src="layout.js"></script>
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<div class="book">
<aside class="contents">
  <div class="brand">
    <a class="wordmark" href="https://omp.sh/">omp</a>
    <div class="icon-links"><a href="https://discord.gg/4NMW9cdXZa" aria-label="Discord">${icon.discord}</a><a href="https://github.com/can1357/oh-my-pi" aria-label="GitHub">${icon.github}</a></div>
  </div>
  <div class="desktop-contents"><div class="contents-title">文档</div>${contents}</div>
  <details class="mobile-contents"><summary>文档 · ${title}</summary>${contents}</details>
</aside>
<main id="main" class="leaf${page.slug === 'index' ? ' overview' : ''}">
  <header class="page-header">
    <div class="running">
      <span class="roman">§ ${String(page.groupIndex + 1).padStart(2, '0')}</span><strong>${escape(page.group.title)}</strong>
      <div class="layout-switch" role="group" aria-label="页面宽度">
        <button type="button" data-view="center" aria-pressed="true">
          <svg viewBox="0 0 20 16" aria-hidden="true"><path d="M2 3v10m16-10v10"/><rect x="6" y="3" width="8" height="10" rx="1"/></svg>居中
        </button>
        <button type="button" data-view="wide" aria-pressed="false">
          <svg viewBox="0 0 20 16" aria-hidden="true"><rect x="2" y="3" width="16" height="10" rx="1"/><path d="M7 8h6"/></svg>宽屏
        </button>
      </div>
    </div>
    <h1>${title}</h1>
    ${page.lede ? `<p class="lede">${escape(page.lede)}</p>` : ''}
  </header>
  <article class="article">${article}</article>
  <nav class="page-turn" aria-label="章节">
    ${previous ? `<a href="${file(previous.slug)}" rel="prev" class="prev">← ${escape(previous.title)}</a>` : ''}
    ${next ? `<a href="${file(next.slug)}" rel="next" class="next">${escape(next.title)} →</a>` : ''}
  </nav>
</main>
</div>
</body>
</html>\n`;
}

const rendered = await Promise.all(chapters.map(async (page, i) => {
  const markdown = await read(new URL(`${page.slug}.md`, source));
  return renderPage(page, i, renderArticle(markdown, page));
}));
for (const { page, target, id } of links) {
  const destination = pagesBySlug.get(target);
  if (!destination || (id && !destination.ids.has(decodeURIComponent(id)))) {
    throw new Error(`${page.slug}: missing destination ${target}${id ? `#${id}` : ''}`);
  }
}
await mkdir(output, { recursive: true });
await Promise.all([
  copyFile(new URL('paper.css', base), new URL('paper.css', output)),
  copyFile(new URL('layout.js', base), new URL('layout.js', output)),
  copyFile(new URL('LICENSE', base), new URL('LICENSE', output)),
  ...chapters.map((chapter, i) => writeFile(new URL(file(chapter.slug), output), rendered[i])),
]);
console.log(`${chapters.length} pages; ${links.length} internal links checked.`);
