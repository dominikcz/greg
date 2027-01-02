/**
 * What the HTML file of a page says about it before any script runs: for search engines,
 * previews of links in chats and the tab of the browser. Used by scripts/generate-static.js.
 */
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { remarkInlineAttrs } from './remarkInlineAttrs.js';

const DESCRIPTION_LENGTH = 200;
/** Paragraphs for a parser of plain Markdown, which Greg turns into something else. */
const GREG_SYNTAX_RE = /^(?::::|<<<|\[\[|\$\$)/;
const FRONTMATTER_RE = /^\uFEFF?---\r?\n[\s\S]*?\r?\n---[^\S\n]*(?:\n|$)/;

/** @param {unknown} value */
function normalizePath(value) {
	const cleaned = String(value ?? '').replace(/^\/+|\/+$/g, '').replace(/\/+/g, '/');
	return cleaned ? `/${cleaned}` : '/';
}

/** @param {unknown} value */
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

/**
 * The locale a route belongs to, with the route of its home page.
 * @param {string} route
 * @param {string} docsBase
 * @param {Record<string, any>} [locales]
 */
function findLocale(route, docsBase, locales = {}) {
	return Object.entries(locales)
		.map(([key, config]) => ({
			root: normalizePath(`${docsBase}/${key === 'root' ? '' : key}`),
			config: config ?? {},
		}))
		.sort((a, b) => b.root.length - a.root.length)
		.find(({ root }) => root === '/' || route === root || route.startsWith(`${root}/`))
		?? { root: normalizePath(docsBase), config: {} };
}

/** @param {any} node @returns {string} */
function textOf(node) {
	if (node.type === 'text' || node.type === 'inlineCode') return node.value;
	if (node.type === 'break') return ' ';
	return (node.children ?? []).map(textOf).join('');
}

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkInlineAttrs);

/**
 * The first paragraph above the sections of a page, as plain text.
 * @param {string} markdown
 */
export function readIntroduction(markdown) {
	const tree = parser.runSync(parser.parse(markdown.replace(FRONTMATTER_RE, '')));
	for (const node of tree.children) {
		if (node.type === 'heading' && node.depth > 1) break;
		if (node.type !== 'paragraph') continue;
		const text = clean(textOf(node));
		// What a colon announces is not there.
		if (text && !GREG_SYNTAX_RE.test(text)) return text.replace(/:$/, '.');
	}
	return '';
}

/** @param {string} text */
function shorten(text) {
	if (text.length <= DESCRIPTION_LENGTH) return text;
	const cut = text.slice(0, DESCRIPTION_LENGTH);
	return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/**
 * @param {{
 *   route: string;
 *   frontmatter?: Record<string, any>;
 *   markdown?: string;
 *   config?: Record<string, any>;
 *   docsBase?: string;
 * }} page
 */
export function describePage({ route, frontmatter = {}, markdown = '', config = {}, docsBase = '/' }) {
	const path = normalizePath(route);
	const { root, config: locale } = findLocale(path, docsBase, config.locales);

	// The same as in MarkdownDocs.svelte, so that the title does not change when the page starts.
	const mainTitle = clean(locale.title ?? config.mainTitle ?? 'Greg');
	const siteTitle = locale.themeConfig?.siteTitle ?? config.siteTitle;
	const site = (siteTitle === false ? '' : clean(siteTitle)) || mainTitle || 'Greg';
	const name = path === root ? '' : path.slice(path.lastIndexOf('/') + 1);
	const title = clean(frontmatter.title ?? name.charAt(0).toUpperCase() + name.slice(1)) || site;
	const fixedTitle = config.useDynamicPageTitle === false;

	return {
		lang: locale.lang,
		dir: locale.dir,
		site,
		title,
		documentTitle: fixedTitle ? mainTitle || 'Greg' : title === site ? site : `${title} | ${site}`,
		description: shorten(
			clean(frontmatter.description ?? frontmatter.hero?.tagline)
				|| readIntroduction(markdown)
				|| clean(locale.description),
		),
	};
}

/** @param {string} value */
const escapeHtml = (value) =>
	value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Puts `tag` in place of what `pattern` matches, or at the end of the head.
 * @param {string} html @param {RegExp} pattern @param {string} tag
 */
function putTag(html, pattern, tag) {
	if (pattern.test(html)) return html.replace(pattern, () => tag);
	return html.replace(/([^\S\n]*)<\/head>/i, (end, indent) => `${indent}  ${tag}\n${end}`);
}

/**
 * Writes what `describePage` tells into the HTML of the site.
 * @param {string} html
 * @param {ReturnType<typeof describePage>} page
 */
export function writePageHead(html, page) {
	let result = html;
	for (const name of /** @type {const} */ (['lang', 'dir'])) {
		const value = page[name];
		if (!value) continue;
		result = result.replace(/<html\b[^>]*>/i, (tag) =>
			tag
				.replace(new RegExp(`\\s${name}\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+)`, 'i'), '')
				.replace(/>$/, () => ` ${name}="${escapeHtml(value)}">`),
		);
	}
	result = putTag(result, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(page.documentTitle)}</title>`);

	const metas = [
		['name', 'description', page.description],
		['property', 'og:type', 'website'],
		['property', 'og:site_name', page.site],
		['property', 'og:title', page.title],
		['property', 'og:description', page.description],
	];
	for (const [attribute, key, content] of metas) {
		if (!content) continue;
		result = putTag(
			result,
			new RegExp(`<meta\\b[^>]*\\b${attribute}\\s*=\\s*["']${key}["'][^>]*>`, 'i'),
			`<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`,
		);
	}
	return result;
}
