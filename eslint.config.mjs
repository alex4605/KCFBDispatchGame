import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';
import globals from 'globals';
import { builtinRules } from 'eslint/use-at-your-own-risk';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

/**
 * Scan all classic <script src="js/..."> files listed in index.html and collect
 * their top-level declarations so ESLint understands cross-file browser globals
 * while still catching real `no-undef` typos and cross-file `no-redeclare`.
 */
function collectScriptGlobals() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scriptFiles = [...html.matchAll(/<script\s+src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
  /** @type {Map<string, Array<{ file: string, kind: string }>>} */
  const decls = new Map();

  const add = (name, file, kind) => {
    let list = decls.get(name);
    if (!list) {
      list = [];
      decls.set(name, list);
    }
    list.push({ file, kind });
  };

  const collectId = (node, file, kind) => {
    if (!node) return;
    if (node.type === 'Identifier') add(node.name, file, kind);
    else if (node.type === 'ObjectPattern') {
      for (const prop of node.properties) collectId(prop.value || prop.argument, file, kind);
    } else if (node.type === 'ArrayPattern') {
      for (const el of node.elements) collectId(el, file, kind);
    } else if (node.type === 'RestElement') collectId(node.argument, file, kind);
    else if (node.type === 'AssignmentPattern') collectId(node.left, file, kind);
  };

  for (const rel of scriptFiles) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;
    const ast = espree.parse(fs.readFileSync(abs, 'utf8'), {
      ecmaVersion: 'latest',
      sourceType: 'script',
    });
    for (const stmt of ast.body) {
      if ((stmt.type === 'FunctionDeclaration' || stmt.type === 'ClassDeclaration') && stmt.id) {
        add(stmt.id.name, rel, stmt.type === 'FunctionDeclaration' ? 'function' : 'class');
      } else if (stmt.type === 'VariableDeclaration') {
        for (const d of stmt.declarations) collectId(d.id, rel, stmt.kind);
      }
    }
  }

  /** @type {Record<string, 'readonly' | 'writable'>} */
  const allGameGlobals = {};
  for (const [name, list] of decls) {
    const writable = list.some((d) => d.kind === 'let' || d.kind === 'var');
    allGameGlobals[name] = writable ? 'writable' : 'readonly';
  }

  return { scriptFiles, decls, allGameGlobals };
}

const { scriptFiles, decls, allGameGlobals } = collectScriptGlobals();

// ESLint 內建的建議規則（等同 @eslint/js recommended），再加上本專案的設定
const recommended = Object.fromEntries(
  [...builtinRules].filter(([, r]) => r.meta?.docs?.recommended).map(([k]) => [k, 'error']),
);

const commonRules = {
  ...recommended,
  // 讀取 localStorage 等可能失敗的操作，空的 catch 是刻意忽略
  'no-empty': ['error', { allowEmptyCatch: true }],
  'no-undef': 'error',
  'no-redeclare': ['error', { builtinGlobals: true }],
  'no-unused-vars': [
    'error',
    {
      vars: 'local',
      args: 'none',
      caughtErrors: 'none',
      ignoreRestSiblings: true,
    },
  ],
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-unreachable': 'error',
  'no-const-assign': 'error',
  'no-global-assign': 'error',
};

// Build per-file configs for each classic browser script so symbols declared in
// *other* files are exposed as globals, while duplicates across files trigger no-redeclare.
const browserScriptConfigs = scriptFiles.map((rel) => {
  /** @type {Record<string, 'readonly' | 'writable'>} */
  const otherGlobals = {};
  for (const [name, list] of decls) {
    const otherEntries = list.filter((d) => d.file !== rel);
    if (otherEntries.length > 0) {
      const writable = otherEntries.some((d) => d.kind === 'let' || d.kind === 'var');
      otherGlobals[name] = writable ? 'writable' : 'readonly';
    }
  }
  return {
    files: [rel],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...otherGlobals,
      },
    },
    rules: commonRules,
  };
});

export default [
  {
    ignores: ['node_modules/**', '_site/**'],
  },
  {
    files: ['js/**/*.js'],
    ignores: scriptFiles,
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...allGameGlobals,
      },
    },
    rules: commonRules,
  },
  ...browserScriptConfigs,
  {
    files: ['server.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: globals.node,
    },
    rules: {
      ...commonRules,
      'no-unused-vars': ['error', { vars: 'all', args: 'after-used', argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['tests/regress.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
        ...globals.browser,
        ...allGameGlobals,
      },
    },
    rules: {
      ...commonRules,
      'no-unused-vars': ['error', { vars: 'all', args: 'none', caughtErrors: 'none' }],
    },
  },
  {
    files: ['eslint.config.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules: {
      ...commonRules,
      'no-unused-vars': ['error', { vars: 'all', args: 'after-used', argsIgnorePattern: '^_' }],
    },
  },
];
