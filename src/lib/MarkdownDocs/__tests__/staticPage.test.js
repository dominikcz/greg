import { describe, expect, it } from 'vitest';
import { describePage, readIntroduction, writePageHead } from '../staticPage.js';

const config = {
	mainTitle: 'Docs',
	locales: {
		'/': { lang: 'en-US', title: 'Acme', description: 'All about Acme.' },
		'/pl/': { lang: 'pl-PL', title: 'Akme' },
		'/ar/': { lang: 'ar', dir: 'rtl' },
	},
};

describe('describePage', () => {
	it.each([
		['/guide/notes', { title: 'Notes' }, 'en-US', 'Notes | Acme'],
		['/guide/notes', {}, 'en-US', 'Notes | Acme'],
		['/pl/guide', { title: 'Przewodnik' }, 'pl-PL', 'Przewodnik | Akme'],
		['/pl', {}, 'pl-PL', 'Akme'],
		['/pl', { title: 'Akme' }, 'pl-PL', 'Akme'],
		['/places', { title: 'Places' }, 'en-US', 'Places | Acme'],
		['/ar/x', { title: 'X' }, 'ar', 'X | Docs'],
	])('names %s %o', (route, frontmatter, lang, documentTitle) => {
		expect(describePage({ route, frontmatter, config })).toMatchObject({ lang, documentTitle });
	});

	it('finds the locale under `docsBase`', () => {
		const page = describePage({ route: '/docs/pl/guide', docsBase: '/docs', config });
		expect(page).toMatchObject({ lang: 'pl-PL', documentTitle: 'Guide | Akme' });
	});

	it('keeps to `siteTitle` and a fixed title', () => {
		const page = { route: '/a', frontmatter: { title: 'A' } };
		expect(describePage({ ...page, config: { mainTitle: 'M', siteTitle: 'S' } }).documentTitle).toBe('A | S');
		expect(describePage({ ...page, config: { mainTitle: 'M', siteTitle: false } }).documentTitle).toBe('A | M');
		expect(describePage({ ...page, config: { mainTitle: 'M', useDynamicPageTitle: false } }).documentTitle).toBe('M');
	});

	it('takes the description of the page, its tagline, its text or that of the site', () => {
		const describe = (frontmatter, markdown = '') =>
			describePage({ route: '/', frontmatter, markdown, config }).description;
		expect(describe({ description: 'Mine', hero: { tagline: 'Tag' } }, 'Text')).toBe('Mine');
		expect(describe({ hero: { tagline: 'Tag' } }, 'Text')).toBe('Tag');
		expect(describe({}, 'Text')).toBe('Text');
		expect(describe({})).toBe('All about Acme.');
	});

	it('cuts a long description between words', () => {
		const { description } = describePage({ route: '/', markdown: 'word, '.repeat(60), config });
		expect(description.length).toBeLessThanOrEqual(201);
		expect(description).toMatch(/word…$/);
	});
});

describe('readIntroduction', () => {
	it('skips what is not text and drops the formatting', () => {
		const markdown = [
			'---\r\ntitle: A\r\n---',
			'# Title',
			'<!-- comment -->',
			'![Picture](a.png){width=100}',
			'::: tip\nNot this\n:::',
			'- a list',
			'Some **bold** `code`,\na [link](/b){target="_blank"} and <b>more</b>:',
			'Second.',
		].join('\n\n');
		expect(readIntroduction(markdown)).toBe('Some bold code, a link and more.');
	});

	it('takes nothing out of the sections', () => {
		expect(readIntroduction('# Title\n\n## Section\n\nOutput:')).toBe('');
	});
});

describe('writePageHead', () => {
	const page = describePage({
		route: '/ar/x',
		frontmatter: { title: 'Cash & <b>$&</b>', description: 'Say "hi"' },
		config,
	});

	it('replaces what the page has and adds the rest, once', () => {
		const html = '<!doctype html>\n<html class="a" lang="en">\n<head>\n  <title>Old</title>\n'
			+ '  <meta content="Old" name="description">\n</head>\n<body></body></html>';
		const result = writePageHead(html, page);
		expect(result).toContain('<html class="a" lang="ar" dir="rtl">');
		expect(result).toContain('<title>Cash &amp; &lt;b&gt;$&amp;&lt;/b&gt; | Docs</title>');
		expect(result).toContain('<meta name="description" content="Say &quot;hi&quot;" />');
		expect(result).toContain('<meta property="og:title" content="Cash &amp; &lt;b&gt;$&amp;&lt;/b&gt;" />');
		expect(result).not.toContain('Old');
		expect(writePageHead(result, page)).toBe(result);
	});

	it('leaves the description of the site where the page has none', () => {
		const html = '<html><head><meta name="description" content="Site" /></head></html>';
		const result = writePageHead(html, describePage({ route: '/a', config: {} }));
		expect(result).toContain('content="Site"');
		expect(result).not.toContain('og:description');
	});
});
