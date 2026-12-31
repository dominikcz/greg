/**
 * remarkCompiledAssets — images on pages compiled by mdsvex (`renderer: mdsvex`).
 *
 * The site base and the docs version are known only in the browser, so addresses are not
 * rewritten here but handed over to the page context:
 *
 *   ![Map](./map.png)      → <MarkdownImage src={"./map.png"} alt={"Map"} />
 *   <img src="/map.png">   → <img src={__gregAssets.url("/map.png")}>
 *
 * Has to run after remarkGlobalComponents (which adds the <script>) and remarkImports.
 */
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { mapMediaAttributes } from './assetUrls.js';
import { getCurrentDir } from './remarkImports.js';

const RELATIVE_RE = /^(?![a-z][a-z\d+\-.]*:|\/|#)/i;
const SCRIPT_OPEN_RE = /^\s*<script\b[^>]*>/i;

const toPosix = (/** @type {string} */ value) => value.replace(/\\/g, '/');

/** @param {{ sourceRoot?: string, docsDir?: string }} [options] */
export function remarkCompiledAssets(options = {}) {
    const sourceRoot = path.resolve(options.sourceRoot ?? process.cwd());
    const docsDir = options.docsDir ?? 'docs';
    const docsRoot = path.resolve(sourceRoot, docsDir);

    return (/** @type {any} */ tree, /** @type {any} */ file) => {
        const pageDir = getCurrentDir(file, sourceRoot, docsDir);
        let usesResolver = false;
        let usesImage = false;

        /**
         * Makes an address from an included file relative to the page that includes it.
         * @param {string} url
         * @param {any} node
         */
        const fromPage = (url, node) => {
            const includeDir = node.data?.__includeDir;
            if (!includeDir || includeDir === pageDir || !RELATIVE_RE.test(url)) return url;
            const target = path.resolve(includeDir, url);
            // Files outside of the docs (`snippets/`) are published under the site root.
            return path.relative(docsRoot, target).startsWith('..')
                ? `/${toPosix(path.relative(sourceRoot, target))}`
                : toPosix(path.relative(pageDir, target));
        };

        visit(tree, (/** @type {any} */ node) => {
            if (node.type === 'image') {
                const { url, alt, title } = node;
                const props = {
                    ...node.data?.hProperties,
                    src: fromPage(url, node),
                    alt: alt ?? '',
                    ...(title ? { title } : {}),
                };
                node.type = 'html';
                node.value = `<MarkdownImage ${Object.entries(props)
                    .map(([name, value]) => `${name}={${JSON.stringify(value)}}`)
                    .join(' ')} />`;
                delete node.data;
                usesImage = true;
                return;
            }
            if (node.type !== 'html' || SCRIPT_OPEN_RE.test(node.value)) return;
            node.value = mapMediaAttributes(node.value, (name, value) => {
                // A Svelte expression inside of the quotes.
                if (value.includes('{')) return null;
                usesResolver = true;
                return name === 'srcset'
                    ? `{__gregAssets.srcset(${JSON.stringify(value)})}`
                    : `{__gregAssets.url(${JSON.stringify(fromPage(value, node))})}`;
            });
        });

        if (!usesResolver && !usesImage) return;
        const script = tree.children.find((/** @type {any} */ node) => node.type === 'html' && SCRIPT_OPEN_RE.test(node.value));
        if (!script) return;
        const lines = [
            usesImage && `import MarkdownImage from '$components/MarkdownImage.svelte';`,
            usesResolver && `import { assetResolver as __gregAssetResolver } from '$components/pageAssets.js';`,
            usesResolver && `const __gregAssets = __gregAssetResolver();`,
        ].filter(Boolean);
        script.value = script.value.replace(SCRIPT_OPEN_RE, (/** @type {string} */ open) => `${open}\n  ${lines.join('\n  ')}`);
    };
}
