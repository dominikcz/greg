import { afterEach, describe, expect, it, vi } from 'vitest';
import { anchorId, scrollToAnchor } from '../anchorScroll.js';

describe('anchorId', () => {
	it.each([
		['#intro', 'intro'],
		['intro', 'intro'],
		['#d%C5%BAwi%C4%99k', 'dźwięk'],
		['#dźwięk', 'dźwięk'],
		['#100%', '100%'],
		['', ''],
		[undefined, ''],
	])('%s -> %s', (hash, expected) => {
		expect(anchorId(hash)).toBe(expected);
	});
});

describe('scrollToAnchor', () => {
	/** A page whose sections are added later, as after loading its content. */
	function createPage(/** @type {string[]} */ ids = []) {
		/** @type {(() => void) | null} */
		let changed = null;
		const scrolled = /** @type {string[]} */ ([]);
		vi.stubGlobal('MutationObserver', class {
			/** @param {() => void} callback */
			constructor(callback) {
				this.callback = callback;
			}
			observe() {
				changed = this.callback;
			}
			disconnect() {
				changed = null;
			}
		});
		const container = /** @type {any} */ ({
			querySelector: (/** @type {string} */ selector) => {
				const id = ids.find((id) => selector === `[id="${id}"]`);
				return id ? { scrollIntoView: () => scrolled.push(id) } : null;
			},
		});
		const add = (/** @type {string} */ id) => {
			ids.push(id);
			changed?.();
		};
		return { container, scrolled, add, isWaiting: () => changed !== null };
	}

	afterEach(() => vi.unstubAllGlobals());

	it('goes at once to a section that is there', () => {
		const page = createPage(['a']);
		scrollToAnchor(page.container, '#a', 'smooth');
		expect(page.scrolled).toEqual(['a']);
		expect(page.isWaiting()).toBe(false);
	});

	it('waits for a section that is not there yet, and goes to it once', () => {
		const page = createPage();
		scrollToAnchor(page.container, '#d%C5%BAwi%C4%99k', 'instant');
		page.add('other');
		expect(page.scrolled).toEqual([]);
		page.add('dźwięk');
		page.add('later');
		expect(page.scrolled).toEqual(['dźwięk']);
		expect(page.isWaiting()).toBe(false);
	});

	it('stops waiting when told to', () => {
		const page = createPage();
		const stop = scrollToAnchor(page.container, '#a', 'instant');
		stop();
		page.add('a');
		expect(page.scrolled).toEqual([]);
	});

	it('does nothing without an anchor', () => {
		const page = createPage();
		scrollToAnchor(page.container, '', 'instant');
		expect(page.isWaiting()).toBe(false);
	});
});
