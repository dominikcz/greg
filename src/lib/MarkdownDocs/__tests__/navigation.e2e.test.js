/**
 * End-to-end test of moving around a site (fixtures/site-project).
 * Slow and needs a Chromium-based browser (Edge/Chrome) — run with `npm run test:e2e`.
 * Skipped when no browser can be launched.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'site-project');

async function launchBrowser() {
	try {
		const { chromium } = await import('playwright-core');
		for (const channel of ['msedge', 'chrome']) {
			try {
				return await chromium.launch({ channel });
			} catch { /* try next */ }
		}
	} catch { /* playwright-core missing */ }
	return null;
}

const browser = await launchBrowser();

describe.runIf(browser)('navigation (end to end)', () => {
	/** @type {any} */
	let server;
	/** @type {any} */
	let page;
	let site = '';

	beforeAll(async () => {
		const vite = await import('vite');
		server = await vite.createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
		await server.listen();
		site = server.resolvedUrls.local[0];
		// The first visit makes Vite bundle the dependencies, and may reload the page.
		const warmUp = await browser.newPage();
		await warmUp.goto(`${site}guide/start`, { waitUntil: 'networkidle' });
		await warmUp.locator('main h1').waitFor();
		await warmUp.close();
	});
	afterAll(async () => {
		await server?.close();
		await browser.close();
	});
	beforeEach(async () => {
		page = await browser.newPage({ viewport: { width: 1400, height: 800 } });
		page.setDefaultTimeout(10000);
	});
	afterEach(() => page.close());

	const address = () => decodeURIComponent(page.url().slice(site.length - 1));
	const main = () => page.locator('main').first();
	const delayMedia = (/** @type {number} */ ms) =>
		page.route('**/guide/media.md*', async (/** @type {any} */ route) => {
			await new Promise((resolve) => setTimeout(resolve, ms));
			await route.continue();
		});
	/** Waits until the heading is at the top of the page, and the page is scrolled down to it. */
	const expectAtTop = (/** @type {string} */ id) =>
		page.waitForFunction((/** @type {string} */ id) => {
			const pane = document.querySelector('main');
			const heading = document.getElementById(id);
			if (!pane || !heading || pane.scrollTop < 1000) return false;
			return Math.abs(heading.getBoundingClientRect().top - pane.getBoundingClientRect().top) < 100;
		}, id, { timeout: 5000 });

	it.each(['Relative', 'absolute'])('goes to the section of another page: %s link', async (name) => {
		await page.goto(`${site}guide/start`);
		await main().getByRole('link', { name }).click();
		await expectAtTop('dictation');
		expect(address()).toBe('/guide/media#dictation');
	});

	it('goes to the section named in the address the site is opened at', async () => {
		await page.goto(`${site}guide/media#dictation`);
		await expectAtTop('dictation');
	});

	it('goes to a section whose name is not ASCII, from a link and from the address', async () => {
		await page.goto(`${site}pl/guide/start`);
		await main().getByRole('link', { name: 'Względny' }).click();
		await expectAtTop('dźwięk');
		await page.reload();
		await expectAtTop('dźwięk');
	});

	it('waits for a page that loads slowly', async () => {
		await page.goto(`${site}guide/start`);
		await delayMedia(600);
		await main().getByRole('link', { name: 'absolute' }).click();
		await expectAtTop('dictation');
	});

	it('goes to the section again after Back', async () => {
		await page.goto(`${site}guide/start`);
		await main().getByRole('link', { name: 'absolute' }).click();
		await expectAtTop('dictation');
		await page.goBack();
		await main().getByRole('heading', { name: 'First run' }).waitFor();
		// Long enough for the browser to have given up on the section by itself.
		await delayMedia(600);
		await page.goForward();
		await expectAtTop('dictation');
	});

	it('goes to a section of the same page', async () => {
		await page.goto(`${site}guide/media`);
		await main().getByRole('link', { name: 'Down' }).click();
		await expectAtTop('dictation');
		expect(address()).toBe('/guide/media#dictation');
	});

	it('does not take a page visited later to the section of the one left before it loaded', async () => {
		await page.goto(`${site}guide/start`);
		/** @type {() => void} */
		let release = () => {};
		const held = new Promise((resolve) => (release = () => resolve(undefined)));
		await page.route('**/guide/media.md*', async (/** @type {any} */ route) => {
			await held;
			await route.continue();
		});
		await main().getByRole('link', { name: 'absolute' }).click();
		await page.locator('aside').getByText('Media', { exact: true }).click();
		release();
		await main().getByRole('heading', { name: 'Dictation' }).waitFor();
		await page.waitForTimeout(300);
		expect(await main().evaluate((/** @type {HTMLElement} */ pane) => pane.scrollTop)).toBe(0);
	});

	it('names the outline in the language of the page, also when the page sets its own levels', async () => {
		const label = page.locator('.outline-title');
		await page.goto(`${site}guide/start`);
		await label.waitFor();
		expect(await label.textContent()).toBe('On this page');
		for (const name of ['start', 'media']) {
			await page.goto(`${site}pl/guide/${name}`);
			await label.waitFor();
			expect(await label.textContent()).toBe('Na tej stronie');
		}
	});

	it('keeps the content within `contentMaxWidth`, in the middle of a wide screen', async () => {
		/** Space on the left and on the right of the content, and of what is under it. */
		const measure = () =>
			main().evaluate((/** @type {HTMLElement} */ pane) =>
				['.markdown-body', '.prev-next'].map((selector) => {
					const part = /** @type {HTMLElement} */ (pane.querySelector(selector));
					const left = part.getBoundingClientRect().left - pane.getBoundingClientRect().left;
					const right = pane.clientWidth - left - part.offsetWidth;
					return { width: part.offsetWidth, left, right };
				}),
			);
		await page.setViewportSize({ width: 2600, height: 900 });
		await page.goto(`${site}guide/start`);
		await main().locator('.prev-next').waitFor();
		for (const { width, left, right } of await measure()) {
			expect(width).toBe(900);
			expect(left).toBeGreaterThan(200);
			expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
		}

		await page.setViewportSize({ width: 390, height: 800 });
		for (const { left, right } of await measure()) expect([left, right]).toEqual([16, 16]);
	});

	it('keeps images within `imageMaxWidth`, but not the preview of one', async () => {
		await page.setViewportSize({ width: 2600, height: 900 });
		await page.goto(`${site}guide/start`);
		const images = ['Wide', 'Wide component'].map((name) => main().getByAltText(name, { exact: true }));
		const widths = async () => {
			const boxes = [];
			for (const image of images) boxes.push(Math.round((await image.boundingBox())?.width ?? 0));
			return boxes;
		};
		await images[0].waitFor();
		await expect.poll(widths).toEqual([600, 600]);

		await images[0].click();
		const preview = page.getByRole('dialog').getByRole('img');
		await expect.poll(async () => (await preview.boundingBox())?.width).toBeGreaterThan(1400);
		await page.keyboard.press('Escape');

		await page.setViewportSize({ width: 390, height: 800 });
		const space = await main().locator('.markdown-body').evaluate((/** @type {HTMLElement} */ body) => body.clientWidth);
		await expect.poll(widths).toEqual([space, space]);
	});

	it('marks in a found heading only what was searched for', async () => {
		await page.goto(`${site}guide/start`);
		await main().getByRole('heading', { name: 'First run' }).waitFor();
		await page.keyboard.press('Control+k');
		await page.keyboard.type('list');
		const result = page.getByRole('dialog').locator('li').filter({ hasText: 'Start' });
		await result.getByText('Your first').waitFor();
		const marks = await result.locator('mark').allTextContents();
		expect(marks.length).toBeGreaterThan(0);
		expect(marks.every((/** @type {string} */ text) => 'list'.includes(text.toLowerCase()))).toBe(true);
	});
});
