const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const run = cmd => execSync(cmd, { stdio: 'inherit' });

const ESM_SPECIFIER_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\$]|\$(?!\{))*`)|(\b(?:import|export)\s+(?:type\s+)?(?:\*\s*(?:as\s+[\w$]+\s*)?|\{[^}]*\}|[\w$]+(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+[\w$]+))?)\s+from\s+|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"]+)\3/g;

function resolveEsmSpecifier(spec, fileDir) {
  if (spec.startsWith('./') || spec.startsWith('../')) {
    if (/\.(?:js|mjs|cjs|json|css)$/.test(spec)) return spec;
    const base = path.resolve(fileDir, spec);
    if (fs.existsSync(`${base}.js`) || fs.existsSync(`${base}.d.ts`)) return `${spec}.js`;
    if (fs.existsSync(path.join(base, 'index.js')) || fs.existsSync(path.join(base, 'index.d.ts'))) {
      return `${spec}/index.js`;
    }
    throw new Error(`Unable to resolve ESM specifier "${spec}" from "${fileDir}"`);
  }
  if (spec.startsWith('dayjs/plugin/') && !/\.(?:js|mjs|cjs)$/.test(spec)) {
    return `${spec}.js`;
  }
  return spec;
}

function addEsmExtensions(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      addEsmExtensions(fullPath);
      continue;
    }
    if (!/\.(?:js|d\.ts)$/.test(entry.name)) continue;

    const source = fs.readFileSync(fullPath, 'utf8');
    const rewritten = source.replace(ESM_SPECIFIER_RE, (match, ignored, prefix, quote, spec) => {
      if (ignored) return match;
      return `${prefix}${quote}${resolveEsmSpecifier(spec, dir)}${quote}`;
    });
    if (rewritten !== source) {
      fs.writeFileSync(fullPath, rewritten);
    }
  }
}

fs.rmSync('dist', { recursive: true, force: true });
run('bunx tsc -p tsconfig.build.json');
addEsmExtensions('dist');
run('bunx tailwindcss -i src/css/style.css -o dist/css/style.css --minify');
