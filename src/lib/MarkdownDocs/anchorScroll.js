/**
 * The id an address points to; browsers and Markdown links percent-encode what is not ASCII.
 * @param {string | undefined} hash with or without `#`
 */
export function anchorId(hash) {
	const raw = String(hash ?? '').replace(/^#/, '');
	try {
		return decodeURIComponent(raw);
	} catch {
		return raw;
	}
}

/**
 * Scrolls to the section named by `hash` as soon as `container` has it: the content of a page
 * is loaded after its address is shown.
 * @param {HTMLElement} container
 * @param {string | undefined} hash
 * @param {ScrollBehavior} behavior
 * @returns {() => void} stops waiting
 */
export function scrollToAnchor(container, hash, behavior) {
	const id = anchorId(hash);
	if (!id) return () => {};
	const scroll = () => {
		const target = container.querySelector(`[id=${JSON.stringify(id)}]`);
		target?.scrollIntoView({ behavior, block: 'start' });
		return !!target;
	};
	if (scroll()) return () => {};
	const observer = new MutationObserver(() => {
		if (scroll()) observer.disconnect();
	});
	observer.observe(container, { childList: true, subtree: true });
	return () => observer.disconnect();
}
