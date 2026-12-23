/* Writes fr/index.html, de/index.html and it/index.html from index.html.
   Run after any change to the English page:  node tools/build-languages.mjs */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { blocks, strings, keep } from './translations.mjs';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('index.html', root), 'utf8');
const SITE = 'https://montradesign.github.io/';
const LANGS = ['en', 'fr', 'de', 'it'];
const ATTRS = ['alt', 'aria-label', 'placeholder', 'title', 'data-message', 'data-type'];
const META = /(<meta (?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:title|twitter:description)" content=")([^"]*)(")/g;
const nbsp = (s) => s.replaceAll('~', '\u00a0');
const problems = new Set();

for (const lang of LANGS.slice(1)) {
  const col = LANGS.indexOf(lang);
  const dict = new Map(strings.map((row) => [row[0], nbsp(row[col])]));
  const held = [];
  const hold = (html) => `\u0000${held.push(html) - 1}\u0000`;
  const translate = (text) => {
    if (dict.has(text)) return dict.get(text);
    if (!keep.includes(text)) problems.add(text);
    return text;
  };

  let page = source;
  for (const row of blocks) {
    if (!page.includes(row[0])) problems.add(row[0]);
    page = page.replaceAll(row[0], () => hold(nbsp(row[col])));
  }
  // comments, scripts, styles and drawings are copied as they are
  page = page.replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>/g, (m) => {
    // drawings can still carry a label, e.g. the hero wordmark
    return hold(m);
  });
  page = page.replace(META, (_, a, text, b) => a + translate(text) + b);
  // text between tags, and the attributes people read or hear
  page = page.split(/(<[^>]*>)/).map((part) => {
    if (part.startsWith('<')) {
      return part.replace(/ ([a-z-]+)="([^"]*)"/g, (m, name, value) =>
        ATTRS.includes(name) && value.trim() ? ` ${name}="${translate(value)}"` : m);
    }
    // held pieces stay; everything around them is translated
    return part.split(/(\u0000\d+\u0000)/).map((piece) => {
      const text = piece.trim();
      if (!text || piece.startsWith('\u0000')) return piece;
      const at = piece.indexOf(text);
      return piece.slice(0, at) + translate(text) + piece.slice(at + text.length);
    }).join('');
  }).join('');
  while (/\u0000\d+\u0000/.test(page)) page = page.replace(/\u0000(\d+)\u0000/g, (_, i) => held[i]);

  // the page sits one folder down
  page = page
    .replace('<html lang="en">', `<html lang="${lang}">`)
    .replace(/\b(href|src|data-src|data-src-small|poster)="(assets|css|js)\//g, '$1="../$2/')
    .replace(`<meta property="og:url" content="${SITE}">`, `<meta property="og:url" content="${SITE}${lang}/">`)
    .replace(`<link rel="canonical" href="${SITE}">`, `<link rel="canonical" href="${SITE}${lang}/">`)
    // language switcher: point the links from here and mark this language
    .replace(/<a([^>]*?) href="[^"]*" data-lang="(\w\w)"( aria-current="page")?/g, (_, before, to) => {
      const href = to === lang ? './' : to === 'en' ? '../' : `../${to}/`;
      return `<a${before} href="${href}" data-lang="${to}"${to === lang ? ' aria-current="page"' : ''}`;
    })
    .replace('<span class="lang__now">EN</span>', `<span class="lang__now">${lang.toUpperCase()}</span>`);

  mkdirSync(new URL(`${lang}/`, root), { recursive: true });
  writeFileSync(new URL(`${lang}/index.html`, root), page);
}

if (problems.size) {
  console.error('No translation for:\n' + [...problems].map((s) => '  ' + JSON.stringify(s)).join('\n'));
  process.exit(1);
}
console.log('Built fr, de, it.');
