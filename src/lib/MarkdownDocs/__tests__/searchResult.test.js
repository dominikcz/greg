import { describe, expect, it } from 'vitest';
import Fuse from 'fuse.js';
import { buildFuseResult } from '../searchResult.js';

/** The same search as in the browser and on the server. */
function search(/** @type {string} */ query, /** @type {any[]} */ sections, title = 'Start') {
	const fuse = new Fuse([{ id: '/start', title, sections }], {
		includeScore: true,
		includeMatches: true,
		threshold: 0.35,
		ignoreLocation: true,
		minMatchCharLength: 2,
		keys: [
			{ name: 'title', weight: 3 },
			{ name: 'sections.heading', weight: 2 },
			{ name: 'sections.content', weight: 1 },
		],
	});
	return buildFuseResult(fuse.search(query)[0]);
}

describe('buildFuseResult', () => {
	it('shows and marks the heading that matches, not one of a section that only mentions the word', () => {
		const result = search('lista', [
			{ heading: 'Pierwsze uruchomienie', anchor: 'first-run', content: 'Lista albo siatka.' },
			{ heading: 'Pierwsza lista', anchor: 'first-list', content: 'Naciśnij przycisk.' },
		]);
		expect(result.sectionTitle).toBe('Pierwsza lista');
		expect(result.sectionTitleHtml).toBe('Pierwsza <mark>lista</mark>');
		expect(result.sectionAnchor).toBe('first-list');
		expect(result.excerptHtml).toBe('Naciśnij przycisk.');
	});

	it('marks the word in the content when no heading has it, and leaves the heading alone', () => {
		const result = search('zebra', [
			{ heading: 'Intro', anchor: 'intro', content: 'Nothing here.' },
			{ heading: 'Animals', anchor: 'animals', content: 'A zebra & a <lion>.' },
		]);
		expect(result.sectionTitleHtml).toBe('Animals');
		expect(result.sectionAnchor).toBe('animals');
		expect(result.excerptHtml).toBe('A <mark>zebra</mark> &amp; a &lt;lion&gt;.');
	});

	it('marks the title, and shows the beginning of the page when nothing else matches', () => {
		const result = search('zebra', [{ heading: 'Intro', anchor: 'intro', content: 'Hello.' }], 'Zebra');
		expect(result.titleHtml).toBe('<mark>Zebra</mark>');
		expect(result.sectionAnchor).toBe('');
		expect(result.excerptHtml).toBe('Hello.');
	});
});
