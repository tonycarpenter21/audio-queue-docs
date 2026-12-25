/**
 * Checks the docs:
 *   1. every ts, tsx, js, jsx and svelte example type-checks against audioq's real types
 *      (```ts signature blocks, which show a function's shape, and blocks after
 *      <!-- skip-check --> are skipped);
 *   2. every page in docs/ is listed in sidebars.ts.
 *
 * An example with a top-level `export` is a whole module and is compiled as written, imports
 * included. Any other example is a snippet: it is compiled inside a function, with every audioq
 * export (and React's hooks, in tsx and jsx) in scope. Of a Svelte example, the script and each
 * {expression} of the markup are compiled, with $store read the way Svelte reads a store.
 *
 * audioq's types come from node_modules/audioq, or from a local checkout:
 *   AUDIOQ_DIR=../audioq npm run check      (run `npm run build` there first)
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { docsDir, markdownFiles, pageId, readText, root, sidebarSource } from './docs-files.mjs';

/** The file extension each fence language is compiled as. */
const EXTENSIONS = { javascript: 'js', js: 'js', jsx: 'jsx', svelte: 'js', ts: 'ts', tsx: 'tsx', typescript: 'ts' };
const REACT_HOOKS = ['useCallback', 'useEffect', 'useMemo', 'useRef', 'useState', 'useSyncExternalStore'];

/**
 * Declarations for what the examples use from outside audioq and React: the Vue and Solid
 * functions (those packages are not installed here, so these give only the shapes the examples
 * rely on) and the value Svelte reads from a store.
 */
const STAND_INS = `
declare module 'vue' {
  export function shallowRef<T>(value: T): { value: T };
  export function onScopeDispose(stop: () => void): void;
}
declare module 'solid-js' {
  export function createSignal<T>(value: T): [get: () => T, set: (next: T) => void];
  export function onCleanup(stop: () => void): void;
}
/** What a Svelte component reads as $store: the value the store passes to its subscribers. */
declare function svelteStoreValue<T>(store: { subscribe(run: (value: T) => void): () => void }): T;
`;

/** Where audioq's type declarations are. */
const audioqTypes = () => {
  const candidates = process.env.AUDIOQ_DIR
    ? [join(resolve(process.env.AUDIOQ_DIR), 'dist', 'types', 'index.d.ts')]
    : [join(root, 'node_modules', 'audioq', 'dist', 'types', 'index.d.ts')];
  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    console.error(
      `audioq types not found (${candidates.join(', ')}).\n` +
        'Install audioq, or point AUDIOQ_DIR at a built checkout: AUDIOQ_DIR=../audioq npm run check'
    );
    process.exit(2);
  }
  return found;
};

/** The examples of a page, each with its fence language and the line its code starts on. */
const codeBlocks = (text) => {
  const lines = text.split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^```(\w+)(\s.*)?$/);
    if (!open || !(open[1] in EXTENSIONS)) continue;
    const skip = /<!--\s*skip-check\s*-->/.test(lines[i - 1] ?? '') || /<!--\s*skip-check\s*-->/.test(lines[i - 2] ?? '');
    const isSignature = /\bsignature\b/.test(open[2] ?? '');
    const start = i + 1;
    let end = start;
    while (end < lines.length && !lines[end].startsWith('```')) end++;
    if (!skip && !isSignature) blocks.push({ code: lines.slice(start, end), language: open[1], line: start + 1 });
    i = end;
  }
  return blocks;
};

const compilerOptions = (typesPath) => ({
  allowJs: true,
  checkJs: true,
  jsx: ts.JsxEmit.ReactJSX,
  lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'],
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noEmit: true,
  paths: { audioq: [typesPath], 'audioq/queue': [join(dirname(typesPath), 'queue.d.ts')] },
  skipLibCheck: true,
  strict: true,
  target: ts.ScriptTarget.ES2020,
  types: []
});

/** Compiles in-memory files with the given options. */
const compile = (files, options) => {
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version, ...rest) =>
    files.has(name) ? ts.createSourceFile(name, files.get(name), version, true) : getSourceFile(name, version, ...rest);
  const fileExists = host.fileExists.bind(host);
  host.fileExists = (name) => files.has(name) || fileExists(name);
  return ts.createProgram([...files.keys()], options, host);
};

/** The names audioq exports, so snippets can use them without imports. JavaScript cannot import types. */
const exportedNames = (options) => {
  const probe = join(root, '.check', 'probe.ts');
  const program = compile(new Map([[probe, "import * as audioq from 'audioq';\nexport { audioq };"]]), options);
  const checker = program.getTypeChecker();
  const declaration = program.getSourceFile(probe).statements[0].importClause.namedBindings;
  const moduleSymbol = checker.getAliasedSymbol(checker.getSymbolAtLocation(declaration.name));
  const isValue = (symbol) => {
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    return (target.flags & ts.SymbolFlags.Value) !== 0;
  };
  const exported = checker.getExportsOfModule(moduleSymbol);
  const namesOf = (symbols) => symbols.map((symbol) => symbol.getName());
  return { all: namesOf(exported), values: namesOf(exported.filter(isValue)) };
};

/**
 * A Svelte example as a module with the same line numbers: the script as written, then each
 * {expression} of the markup as a statement. A $name is the value of the store `name`.
 */
const svelteModule = (code) => {
  const scriptEnd = code.findIndex((line) => /^\s*<\/script>/.test(line));
  const stores = [...new Set(code.join('\n').match(/\$[A-Za-z_]\w*/g) ?? [])];
  return code.map((line, index) => {
    if (index < scriptEnd) return /^\s*<script[\s>]/.test(line) ? '' : line;
    if (index === scriptEnd) return stores.map((store) => `const ${store} = svelteStoreValue(${store.slice(1)});`).join(' ');
    return [...line.matchAll(/\{([^#:/@{}][^{}]*)\}/g)].map((match) => `void (${match[1]});`).join(' ');
  });
};

/** A snippet inside a function, after imports of what it may use without importing it. */
const snippetModule = (block, names) => {
  const isTypeScript = EXTENSIONS[block.language].startsWith('ts');
  const usesReact = EXTENSIONS[block.language].endsWith('x');
  const imports = block.code.filter((line) => /^import\s/.test(line) && !/from 'audioq'/.test(line));
  // Names the example imports itself (from 'audioq/queue', say) are left out of the shared imports.
  const ownImports = new Set(
    imports.flatMap((line) => (/\{([^}]*)\}/.exec(line)?.[1] ?? '').split(',')).map((name) => name.trim())
  );
  const shared = (list, source) =>
    `import { ${list.filter((name) => !ownImports.has(name)).join(', ')} } from '${source}';`;
  const header = [
    shared(isTypeScript ? names.all : names.values, 'audioq'),
    ...(usesReact ? [shared(REACT_HOOKS, 'react')] : []),
    ...imports,
    ...(isTypeScript ? ['declare const button: HTMLButtonElement;'] : []),
    `export async function example()${isTypeScript ? ': Promise<void>' : ''} {`
  ];
  const body = block.code.filter((line) => !/^import\s/.test(line));
  return { headerLines: header.length, lines: [...header, ...body, '}'] };
};

/** The lines an example is compiled as, and how many of them come before its own first line. */
const exampleModule = (block, names) => {
  if (block.language === 'svelte') return { headerLines: 0, lines: svelteModule(block.code) };
  if (block.code.some((line) => /^export\s/.test(line))) return { headerLines: 0, lines: block.code };
  return snippetModule(block, names);
};

const checkExamples = () => {
  const options = compilerOptions(audioqTypes());
  const names = exportedNames(options);
  const files = new Map([[join(root, '.check', 'stand-ins.d.ts'), STAND_INS]]);
  const origins = new Map();
  for (const page of markdownFiles(docsDir)) {
    codeBlocks(readText(page)).forEach((block, index) => {
      const { headerLines, lines } = exampleModule(block, names);
      const name = join(root, '.check', `${relative(docsDir, page)}-${index}.${EXTENSIONS[block.language]}`);
      files.set(name, lines.join('\n'));
      origins.set(name, { headerLines, line: block.line, page: relative(root, page) });
    });
  }
  const program = compile(files, options);
  const problems = [];
  for (const [name, origin] of origins) {
    for (const diagnostic of ts.getPreEmitDiagnostics(program, program.getSourceFile(name))) {
      const { line } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
      problems.push(
        `${origin.page}:${origin.line + line - origin.headerLines} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`
      );
    }
  }
  return { count: origins.size, problems };
};

const checkSidebar = () => {
  const sidebar = sidebarSource();
  const problems = [];
  for (const page of markdownFiles(docsDir)) {
    const id = readText(page).match(/^---[\s\S]*?\nid:\s*(\S+)[\s\S]*?\n---/)?.[1];
    const fullId = id ? pageId(page).replace(/[^/]+$/, id) : pageId(page);
    if (!sidebar.includes(`'${fullId}'`)) problems.push(`docs/${relative(docsDir, page)} is not listed in sidebars.ts`);
  }
  return problems;
};

/** Compiler options tsconfig.json must keep (npm run typecheck covers the site's own code). */
const checkStrictness = () => {
  const text = readFileSync(join(root, 'tsconfig.json'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  const options = JSON.parse(text).compilerOptions ?? {};
  const on = ['strict', 'noUncheckedIndexedAccess', 'exactOptionalPropertyTypes', 'noImplicitReturns', 'noPropertyAccessFromIndexSignature', 'noUnusedLocals', 'noUnusedParameters'];
  const off = ['allowUnreachableCode', 'allowUnusedLabels'];
  return [
    ...on.filter((flag) => options[flag] !== true).map((flag) => `tsconfig.json: "${flag}" must be true`),
    ...off.filter((flag) => options[flag] !== false).map((flag) => `tsconfig.json: "${flag}" must be false`)
  ];
};

const examples = checkExamples();
const sidebarProblems = checkSidebar();
const problems = [...examples.problems, ...sidebarProblems, ...checkStrictness()];
problems.forEach((problem) => console.log(problem));
console.log(
  `${examples.count} examples type-checked, ${markdownFiles(docsDir).length} pages checked against the sidebar: ` +
    `${problems.length} problem(s)`
);
process.exit(problems.length === 0 ? 0 : 1);
