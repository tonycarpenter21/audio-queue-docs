/** What the docs scripts share: where the pages are and how to read them. */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const docsDir = join(root, 'docs');
export const SITE = 'https://tonycarpenter21.github.io/audio-queue-docs';

/** A text file with LF line endings, whichever line endings Git checked it out with. */
export const readText = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

/** Every Markdown file under a directory. */
export const markdownFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return markdownFiles(path);
    return /\.mdx?$/.test(name) ? [path] : [];
  });

/** A page's id, as sidebars.ts and its address use it: the path under docs/ without the extension. */
export const pageId = (path) =>
  relative(docsDir, path)
    .replace(/\.mdx?$/, '')
    .split(sep)
    .join('/');

/** sidebars.ts without its comments, so a commented-out sample entry is not taken for a page. */
export const sidebarSource = () =>
  readText(join(root, 'sidebars.ts'))
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
