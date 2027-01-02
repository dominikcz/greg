/**
 * scripts/generate-static.js
 *
 * Post-build step: writes dist/{route}/index.html for every known docs route, so the
 * site works on static hosts without rewrite rules. Each is a copy of dist/index.html
 * with the title, description and language of its page; the content is still rendered
 * in the browser.
 *
 * Usage: node scripts/generate-static.js
 * (Called by `greg build:static` and by multi-version builds.)
 */

import fs from 'node:fs';
import path from 'node:path';
import { loadGregConfig } from '../src/lib/MarkdownDocs/loadGregConfig.js';
import { describePage, writePageHead } from '../src/lib/MarkdownDocs/staticPage.js';
import { parseFrontmatter } from '../src/lib/MarkdownDocs/vitePluginFrontmatter.js';

function parseArgs(argv) {
    const out = { docsDir: 'docs', srcDir: '/', distDir: 'dist' };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--docsDir' && argv[i + 1]) out.docsDir = argv[++i];
        if (a === '--srcDir' && argv[i + 1]) out.srcDir = argv[++i];
        if (a === '--distDir' && argv[i + 1]) out.distDir = argv[++i];
    }
    return out;
}

const { docsDir, srcDir, distDir } = parseArgs(process.argv.slice(2));
const DIST = path.resolve(distDir);
const DOCS = path.resolve(docsDir);

function normalizeRoute(route) {
    const cleaned = String(route || '').trim().replace(/\\/g, '/').replace(/\/+/g, '/');
    if (!cleaned || cleaned === '/') return '/';
    return '/' + cleaned.replace(/^\/+|\/+$/g, '');
}

/** Adds the routes of the pages in `dir` to `routes`, with the file of each. */
function collectRoutes(dir, base, routes) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('__')) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            collectRoutes(full, `${base}/${entry.name}`, routes);
        } else if (entry.isFile() && entry.name.endsWith('.md')) {
            // /docs/guide/index.md → /docs/guide, /docs/guide/routing.md → /docs/guide/routing
            const route = entry.name === 'index.md' ? base : `${base}/${entry.name.replace(/\.md$/, '')}`;
            routes.set(normalizeRoute(route), full);
        }
    }
    return routes;
}

const src = path.join(DIST, 'index.html');
if (!fs.existsSync(src)) {
    console.error(`${src} not found - run npm run build first.`);
    process.exit(1);
}

const template = fs.readFileSync(src, 'utf8');
const config = await loadGregConfig();
// The root has a page even without an index.md.
const routes = collectRoutes(DOCS, srcDir, new Map([[normalizeRoute(srcDir), null]]));

for (const [route, file] of routes) {
    const markdown = file ? fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '') : '';
    const page = describePage({
        route,
        frontmatter: parseFrontmatter(markdown),
        markdown,
        config,
        docsBase: srcDir,
    });
    const outFile = path.join(DIST, route, 'index.html');
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, writePageHead(template, page));
    console.log(`  ✓  ${route === '/' ? '' : route}/index.html`);
}

console.log(`\nStatic export: ${routes.size} routes written to ${path.relative(process.cwd(), DIST) || '.'}/`);
