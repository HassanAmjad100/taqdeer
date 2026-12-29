/**
 * Turns dist-portable/ into a copy that works from any folder, for private previews.
 * It drops the page-level CSP because preview hosts add scripts of their own.
 * Publish dist/ for the real site.
 */
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

const root = 'dist-portable';
const about = 'Taqdeer, a career planner for 11th and 12th grade students in Pakistan. Answer questions about what you enjoy, get three or four careers with reasons, compare universities in Lahore and Islamabad, and build a plan. Dark illustrated site with a flock of sheep walking one way and one pink sheep walking the other.';
const files = (await readdir(root, { recursive: true })).map((f) => join(root, f));
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const up = `${relative(dirname(file), root) || '.'}/`;
  const html = (await readFile(file, 'utf8'))
    .replace(/<meta http-equiv="content-security-policy"[^>]*>/i, '')
    .replace('<html ', `<html data-root="${up}" `)
    .replace(/((?:href|src|component-url|renderer-url|before-hydration-url)=")\/(?!\/)([^"]*)"/g, (_, attr, path) => {
      const [, folder, rest] = /^([^?#]*)(.*)$/.exec(path);
      const page = folder === '' || folder.endsWith('/');
      return `${attr}${up}${folder}${page ? 'index.html' : ''}${rest}"`;
    });
  await writeFile(file, up === './' && file.endsWith('index.html') ? html.replace('</title>', `</title><meta name="claude:search" content="${about}">`) : html);
}
for (const file of files.filter((f) => f.endsWith('.css'))) {
  await writeFile(file, (await readFile(file, 'utf8')).replace(/url\((["']?)\/(?!\/)/g, `url($1${relative(dirname(file), root)}/`));
}
// Some preview hosts reserve names that start with an underscore.
for (const file of files.filter((f) => /\.(html|css|js)$/.test(f))) {
  await writeFile(file, (await readFile(file, 'utf8')).replaceAll('_astro/', 'assets/'));
}
await rename(join(root, '_astro'), join(root, 'assets'));
// These only mean something at the root of a real domain.
for (const name of ['_headers', 'robots.txt', 'sitemap.xml']) await rm(join(root, name), { force: true });
