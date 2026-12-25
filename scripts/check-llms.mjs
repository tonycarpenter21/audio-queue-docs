/**
 * Checks the llms.txt and llms-full.txt in a directory against the pages in docs/: both files are
 * there, llms.txt gives every page a title and a description, and llms-full.txt has every page's
 * text without its front matter. The site's "llms-files" plugin (docusaurus.config.ts) runs this
 * on the output of every build, so a site whose llms.txt link is broken or empty cannot be
 * published.
 *   node scripts/check-llms.mjs [directory]     (static/ when no directory is given)
 */
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { SITE, docsDir, markdownFiles, pageId, readText, root } from './docs-files.mjs';

const dir = resolve(process.argv[2] ?? join(root, 'static'));
const urls = markdownFiles(docsDir).map((page) => `${SITE}/${pageId(page)}`);
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A page is listed as "- [title](address): description". */
const summaryProblems = (text) =>
  urls
    .filter((url) => !new RegExp(`^- \\[[^\\]]+\\]\\(${escaped(url)}\\): \\S`, 'm').test(text))
    .map((url) => `llms.txt has no title and description for ${url}`);

/** A page starts with a comment giving its address; its own text follows. */
const fullProblems = (text) =>
  urls.flatMap((url) => {
    const marker = `<!-- ${url} -->\n\n`;
    const start = text.indexOf(marker);
    if (start < 0) return [`llms-full.txt does not have ${url}`];
    return text.startsWith('---\n', start + marker.length) ? [`llms-full.txt has the front matter of ${url}`] : [];
  });

const problems = [
  ['llms.txt', summaryProblems],
  ['llms-full.txt', fullProblems]
].flatMap(([name, check]) => {
  const path = join(dir, name);
  return existsSync(path) ? check(readText(path)) : [`${name} is missing`];
});

const where = relative(root, dir) || '.';
problems.forEach((problem) => console.error(`${where}: ${problem}`));
console.log(`${where}: llms.txt and llms-full.txt checked for ${urls.length} pages: ${problems.length} problem(s)`);
process.exit(problems.length === 0 ? 0 : 1);
