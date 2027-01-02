/**
 * End-to-end test of `greg build:static` (fixtures/site-project), on a server that only
 * sends files, like GitHub Pages. Slow — run with `npm run test:e2e`.
 * Skipped when no browser can be launched.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, 'fixtures', 'site-project');
const cli = path.resolve(here, '../../../../bin/greg.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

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

describe.runIf(browser)('static build (end to end)', () => {
	const out = fs.mkdtempSync(path.join(os.tmpdir(), 'greg-static-'));
	/** @type {import('node:http').Server} */
	let server;
	let site = '';

	beforeAll(async () => {
		const build = spawnSync(process.execPath, [cli, 'build:static'], {
			cwd: root,
			env: { ...process.env, GREG_OUT_DIR: out },
			encoding: 'utf8',
		});
		if (build.status !== 0) throw new Error(build.stdout + build.stderr);

		server = createServer((request, response) => {
			const { pathname } = new URL(request.url ?? '/', 'http://localhost');
			let file = path.join(out, decodeURIComponent(pathname).replace(/^\/sub\//, '/'));
			if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
				if (!pathname.endsWith('/')) {
					response.writeHead(301, { Location: `${pathname}/` }).end();
					return;
				}
				file = path.join(file, 'index.html');
			}
			if (!fs.existsSync(file)) {
				response.writeHead(404).end();
				return;
			}
			response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'text/plain' });
			response.end(fs.readFileSync(file));
		});
		await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
		site = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/sub/`;
	});
	afterAll(async () => {
		server?.close();
		await browser.close();
		fs.rmSync(out, { recursive: true, force: true });
	});

	it.each([
		['', 'en-US', 'Home | Fixture Site', 'Home'],
		['guide/start', 'en-US', 'Start | Fixture Site', 'Start'],
		['pl', 'pl-PL', 'Strona główna | Fixture Site', 'Strona główna'],
		['pl/guide/start', 'pl-PL', 'Początek | Fixture Site', 'Początek'],
	])('sends the page %s named, and its title stays when it starts', async (address, lang, title, heading) => {
		const html = await (await fetch(site + address)).text();
		expect(html).toContain(`lang="${lang}"`);
		expect(html).toContain(`<title>${title}</title>`);

		const page = await browser.newPage();
		await page.goto(site + address);
		await page.locator('main h1', { hasText: heading }).waitFor();
		expect(await page.title()).toBe(title);
		expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang);
		await page.close();
	});
});
