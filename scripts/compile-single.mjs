import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const srcPath = path.join(rootDir, 'Build X.html');
const outHtmlPath = path.join(rootDir, 'DingleCraft-Compiled.html');
const outGzPath = path.join(rootDir, 'DingleCraft-Compiled.html.gz');

const raw = fs.readFileSync(srcPath, 'utf8');
const rawBytes = Buffer.byteLength(raw, 'utf8');

const cssBlocks = [];
const jsBlocks = [];

let shell = raw.replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => {
  const minCss = esbuild.transformSync(css, { loader: 'css', minify: true }).code.trim();
  const idx = cssBlocks.length;
  cssBlocks.push(`<style>${minCss}</style>`);
  return `__STYLE_TOKEN_${idx}__`;
});

shell = shell.replace(/<script(\s+[^>]*)?>([\s\S]*?)<\/script>/g, (_, attrs = '', js) => {
  const minJs = esbuild.transformSync(js, {
    loader: 'js',
    minify: true,
    target: 'es2020',
  }).code.trim();
  const idx = jsBlocks.length;
  jsBlocks.push(`<script${attrs}>${minJs}</script>`);
  return `__SCRIPT_TOKEN_${idx}__`;
});

// Safe HTML shell compression (comments + inter-tag whitespace only)
shell = shell
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/>\s+</g, '><')
  .replace(/\s{2,}/g, ' ')
  .trim();

let compiled = shell;
cssBlocks.forEach((block, i) => {
  compiled = compiled.replace(`__STYLE_TOKEN_${i}__`, () => block);
});
jsBlocks.forEach((block, i) => {
  compiled = compiled.replace(`__SCRIPT_TOKEN_${i}__`, () => block);
});

const builtAt = new Date().toISOString();
if (compiled.includes('</head>')) {
  compiled = compiled.replace('</head>', `<meta name="build-updated" content="${builtAt}"></head>`);
}

const compiledBytes = Buffer.byteLength(compiled, 'utf8');
const gzipBuf = zlib.gzipSync(Buffer.from(compiled, 'utf8'), { level: 9 });

fs.writeFileSync(outHtmlPath, compiled, 'utf8');
fs.writeFileSync(outGzPath, gzipBuf);

console.log(JSON.stringify({
  sourceFile: 'Build X.html',
  sourceBytes: rawBytes,
  sourceKB: (rawBytes / 1024).toFixed(2),
  compiledFile: 'DingleCraft-Compiled.html',
  compiledBytes,
  compiledKB: (compiledBytes / 1024).toFixed(2),
  gzipFile: 'DingleCraft-Compiled.html.gz',
  gzipBytes: gzipBuf.length,
  gzipKB: (gzipBuf.length / 1024).toFixed(2),
}, null, 2));
