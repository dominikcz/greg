/**
 * vitePluginFrontmatter
 *
 * Scans all markdown files under `docsDir` at build/dev time, extracts their
 * YAML frontmatter using js-yaml and exposes the result as a virtual module:
 *
 *   import frontmatters from 'virtual:greg-frontmatter';
 *   // → Record<string, { title?, order?, layout?, hero?, features?, ... }>
 *   // keys are route-prefixed paths, e.g. '/docs/guide/index.md'
 *
 * Pages with `renderer: mdsvex` are Svelte components; their loaders are exposed as
 *
 *   import compiledPages from 'virtual:greg-compiled-pages';
 *   // → Record<string, () => Promise<{ default: Component }>>, with the same keys
 *
 * HMR: when a .md file changes its virtual module is invalidated so the dev
 * server reloads navigation/layout info without a full page reload.
 */

import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

const VIRTUAL_ID = 'virtual:greg-frontmatter';
const RESOLVED_ID = '\0' + VIRTUAL_ID;
const COMPILED_ID = 'virtual:greg-compiled-pages';
const RESOLVED_COMPILED_ID = '\0' + COMPILED_ID;

/** Extract the YAML block between the first pair of `---` lines. */
export function parseFrontmatter(content) {
    const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!m) return {};
    try {
        const parsed = loadYaml(m[1]);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? parsed
            : {};
    } catch {
        return {};
    }
}

function normalizeSrcDir(value) {
    const cleaned = String(value ?? '').replace(/^\/+|\/+$/g, '');
    return cleaned ? `/${cleaned}` : '/';
}

function isTraversableDirectory(entry, fullPath) {
    if (entry.isDirectory()) return true;
    if (!entry.isSymbolicLink()) return false;
    try {
        return fs.statSync(fullPath).isDirectory();
    } catch {
        return false;
    }
}

/**
 * Collect frontmatter of every markdown file under `docsDir`.
 * Keys are URL paths prefixed with `srcDir` (e.g. '/docs/guide/index.md').
 * Shared by the virtual module and the `greg pdf` CLI.
 */
export function collectFrontmatters(options = {}) {
    return Object.fromEntries(
        [...collectPages(options)].map(([key, page]) => [key, page.frontmatter]),
    );
}

function collectPages({ root = process.cwd(), docsDir = 'docs', srcDir = '/docs' } = {}) {
    const absDirs = (Array.isArray(docsDir) ? docsDir : [docsDir]).map(d => path.resolve(root, d));
    const normalizedSrcDir = normalizeSrcDir(srcDir);
    const pages = new Map();

    function walk(dir, baseDir) {
        let items;
        try { items = fs.readdirSync(dir, { withFileTypes: true }); }
        catch { return; }
        for (const item of items) {
            const full = path.join(dir, item.name);
            if (isTraversableDirectory(item, full)) {
                walk(full, baseDir);
            } else if (item.isFile() && item.name.endsWith('.md') && !item.name.startsWith('__')) {
                const rel = path.relative(baseDir, full).replace(/\\/g, '/');
                const viteKey = normalizedSrcDir === '/'
                    ? `/${rel}`
                    : `${normalizedSrcDir}/${rel}`; // e.g. /docs/guide/index.md
                try {
                    // Some editors start a file with a byte order mark, which would hide the frontmatter.
                    const content = fs.readFileSync(full, 'utf8').replace(/^\uFEFF/, '');
                    const stat = fs.statSync(full);
                    pages.set(viteKey, {
                        file: full.replace(/\\/g, '/'),
                        frontmatter: {
                            ...parseFrontmatter(content),
                            _mtime: stat.mtime.toISOString(),
                        },
                    });
                } catch { /* skip unreadable files */ }
            }
        }
    }

    for (const absDocsDir of absDirs) {
        walk(absDocsDir, absDocsDir);
    }
    return pages;
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------
export function vitePluginFrontmatter({ docsDir = 'docs', srcDir = '/docs' } = {}) {
    let root = process.cwd();

    /** Collect all .md paths and return the virtual module source. */
    function buildModule() {
        return `export default ${JSON.stringify(collectFrontmatters({ root, docsDir, srcDir }))};`;
    }

    function buildCompiledModule() {
        const loaders = [...collectPages({ root, docsDir, srcDir })]
            .filter(([, page]) => page.frontmatter.renderer === 'mdsvex')
            .map(([key, page]) => `${JSON.stringify(key)}: () => import(${JSON.stringify(page.file)})`);
        return `export default {\n${loaders.join(',\n')}\n};`;
    }

    return {
        name: 'greg:frontmatter',

        configResolved(config) {
            root = config.root;
        },

        resolveId(id) {
            if (id === VIRTUAL_ID) return RESOLVED_ID;
            if (id === COMPILED_ID) return RESOLVED_COMPILED_ID;
        },

        load(id) {
            if (id === RESOLVED_ID) return buildModule();
            if (id === RESOLVED_COMPILED_ID) return buildCompiledModule();
        },

        handleHotUpdate({ file, server }) {
            if (file.endsWith('.md')) {
                const modules = [RESOLVED_ID, RESOLVED_COMPILED_ID]
                    .map((id) => server.moduleGraph.getModuleById(id))
                    .filter(Boolean);
                for (const mod of modules) server.moduleGraph.invalidateModule(mod);
                if (modules.length) server.hot.send({ type: 'full-reload' });
            }
        },
    };
}
