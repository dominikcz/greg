/**
 * Turns results of Fuse.js into what the search window shows. Used by the browser, which searches
 * the index itself (`search.provider: 'local'`), and by the search servers.
 */

/**
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/**
 * @param {string} text
 * @param {[number,number][]} indices
 * @returns {string}
 */
function highlightText(text, indices) {
	if (!indices?.length) return escapeHtml(text);
	let html = '';
	let last = 0;
	for (const [s, e] of indices) {
		if (s >= text.length) break;
		if (s > last) html += escapeHtml(text.slice(last, s));
		html += `<mark>${escapeHtml(text.slice(s, e + 1))}</mark>`;
		last = e + 1;
	}
	html += escapeHtml(text.slice(last));
	return html;
}

/**
 * @param {string} text
 * @param {[number,number][]} indices
 * @param {number} [contextLen]
 * @returns {string}
 */
function getExcerptHtml(text, indices, contextLen = 150) {
	if (!text) return '';
	if (!indices?.length) {
		return escapeHtml(text.slice(0, contextLen)) + (text.length > contextLen ? '…' : '');
	}
	const firstMatchStart = indices[0][0];
	const from = Math.max(0, firstMatchStart - 50);
	const to = Math.min(text.length, from + contextLen);
	const sliced = text.slice(from, to);
	const adjusted = indices
		.map(([s, e]) => [s - from, e - from])
		.filter(([s, e]) => e >= 0 && s < sliced.length)
		.map(([s, e]) => [Math.max(0, s), Math.min(sliced.length - 1, e)]);

	const prefix = from > 0 ? '…' : '';
	const suffix = to < text.length ? '…' : '';
	let html = prefix;
	let last = 0;
	for (const [s, e] of adjusted) {
		if (s > last) html += escapeHtml(sliced.slice(last, s));
		html += `<mark>${escapeHtml(sliced.slice(s, e + 1))}</mark>`;
		last = e + 1;
	}
	html += escapeHtml(sliced.slice(last)) + suffix;
	return html;
}

/**
 * Convert a raw Fuse.js result object into a client-ready SearchResult.
 * @param {any} fuseResult
 * @returns {{ id: string; title: string; titleHtml: string; sectionTitle: string; sectionTitleHtml: string; sectionAnchor: string; excerptHtml: string; score: number }}
 */
export function buildFuseResult(fuseResult) {
	const { item, matches = [], score = 1 } = fuseResult;

	const sorted = [...matches].sort(
		(a, b) =>
			b.indices.reduce((s, [x, y]) => s + (y - x), 0) -
			a.indices.reduce((s, [x, y]) => s + (y - x), 0),
	);

	const titleMatch = sorted.find(m => m.key === 'title');
	const sectionContent = sorted.find(m => m.key === 'sections.content');
	const sectionHeading = sorted.find(m => m.key === 'sections.heading');

	let excerptHtml = '', sectionTitle = '', sectionTitleHtml = '', sectionAnchor = '';

	if (sectionHeading) {
		const sec = item.sections[sectionHeading.refIndex];
		sectionTitle = sec?.heading ?? '';
		sectionTitleHtml = highlightText(sectionTitle, sectionHeading.indices);
		sectionAnchor = sec?.anchor ?? '';
		// Heading match is usually the most relevant intent signal.
		excerptHtml = escapeHtml((sec?.content ?? '').slice(0, 150));
	} else if (sectionContent) {
		const sec = item.sections[sectionContent.refIndex];
		sectionTitle = sec?.heading ?? '';
		sectionTitleHtml = escapeHtml(sectionTitle);
		sectionAnchor = sec?.anchor ?? '';
		excerptHtml = getExcerptHtml(sectionContent.value, sectionContent.indices);
	} else {
		sectionTitleHtml = escapeHtml(sectionTitle);
		excerptHtml = escapeHtml((item.sections[0]?.content ?? '').slice(0, 150));
	}

	if (!sectionTitleHtml) sectionTitleHtml = escapeHtml(sectionTitle);

	const titleHtml = titleMatch
		? highlightText(item.title, titleMatch.indices)
		: escapeHtml(item.title);

	return { id: item.id, title: item.title, titleHtml, sectionTitle, sectionTitleHtml, sectionAnchor, excerptHtml, score };
}
