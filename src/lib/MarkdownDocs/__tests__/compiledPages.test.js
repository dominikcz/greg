import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import { remarkCompiledAssets } from '../remarkCompiledAssets.js';
import { remarkGlobalComponents } from '../remarkGlobalComponents.js';
import { remarkImports } from '../remarkImports.js';
import { vitePluginFrontmatter } from '../vitePluginFrontmatter.js';

/** @type {string} */
let root;
beforeAll(() => {
	root = fs.mkdtempSync(path.join(os.tmpdir(), 'greg-'));
	const write = (/** @type {string} */ file, /** @type {string} */ text) => {
		fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
		fs.writeFileSync(path.join(root, file), text);
	};
	write('docs/guide/svelte.md', '---\nrenderer: mdsvex\n---\n# A');
	write('docs/guide/with-bom.md', '\uFEFF---\r\nrenderer: mdsvex\r\n---\r\n# C');
	write('docs/guide/plain.md', '# B');
	write('docs/shared/__part.md', '![P](./p.png)');
	write('snippets/part.md', '![S](./s.png)');
});
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

describe('virtual:greg-compiled-pages', () => {
	it('lists only the pages with renderer: mdsvex, by their docs address', () => {
		const plugin = vitePluginFrontmatter({ docsDir: 'docs', srcDir: '/manual' });
		plugin.configResolved({ root });
		const code = plugin.load(plugin.resolveId('virtual:greg-compiled-pages'));

		expect(code).toMatch(/"\/manual\/guide\/svelte\.md": \(\) => import\(".*\/docs\/guide\/svelte\.md"\)/);
		expect(code).toContain('/manual/guide/with-bom.md');
		expect(code).not.toContain('plain.md');
		expect(code).not.toContain('\\\\');
	});
});

describe('remarkCompiledAssets', () => {
	const transform = async (/** @type {string} */ markdown) => {
		const processor = unified()
			.use(remarkParse)
			.use(remarkGlobalComponents)
			.use(remarkImports, { sourceRoot: root, docsDir: 'docs' })
			.use(remarkCompiledAssets, { sourceRoot: root, docsDir: 'docs' });
		const file = { path: path.join(root, 'docs/guide/svelte.md'), value: markdown };
		const tree = await processor.run(processor.parse(markdown), /** @type {any} */ (file));
		/** @type {string[]} */
		const html = [];
		const walk = (/** @type {any} */ node) => {
			if (node.type === 'html') html.push(node.value);
			node.children?.forEach(walk);
		};
		walk(tree);
		return html.join('\n');
	};

	it('leaves the address of a Markdown image to the page', async () => {
		const html = await transform('![A "b" {c}](./a.png "T")');
		expect(html).toContain('<MarkdownImage src={"./a.png"} alt={"A \\"b\\" {c}"} title={"T"} />');
		expect(html).toContain("import MarkdownImage from '$components/MarkdownImage.svelte';");
	});

	it('does the same for HTML, but not for expressions', async () => {
		const html = await transform('<img src="/a.png" srcset="/a.png 1x">\n\n<img src={picture}>\n\n<img src="/{name}.png">');
		expect(html).toContain('<img src={__gregAssets.url("/a.png")} srcset={__gregAssets.srcset("/a.png 1x")}>');
		expect(html).toContain('<img src={picture}>');
		expect(html).toContain('<img src="/{name}.png">');
	});

	it('resolves images of included files against those files', async () => {
		const html = await transform('<!--@include: /shared/__part.md-->\n\n<!--@include: @/snippets/part.md-->');
		expect(html).toContain('src={"../shared/p.png"}');
		expect(html).toContain('src={"/snippets/s.png"}');
	});

	it('adds nothing to a page without images', async () => {
		expect(await transform('Text')).not.toMatch(/MarkdownImage|gregAsset/);
	});
});
