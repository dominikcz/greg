import { describe, expect, it } from 'vitest';
import { findActiveVersion, resolveVersionPrefix, stripBase, stripVersion, withVersion } from '../versionPaths.js';

describe('versionPaths', () => {
	it.each([
		[undefined, '/', '/__versions'],
		[undefined, '/greg/', '/__versions'],
		['/greg/__versions', '/greg/', '/__versions'],
		['/old/', '/greg', '/old'],
		['/docs-old', '/docs', '/docs-old'],
	])('prefix %s with base %s is %s', (pathPrefix, base, expected) => {
		expect(resolveVersionPrefix(pathPrefix, base)).toBe(expected);
	});

	it('strips only a whole base segment', () => {
		expect(stripBase('/greg/guide', '/greg/')).toBe('/guide');
		expect(stripBase('/greg', '/greg')).toBe('/');
		expect(stripBase('/gregory/guide', '/greg/')).toBe('/gregory/guide');
	});

	it('finds and strips the version', () => {
		expect(findActiveVersion('/__versions/2.0/guide', '/__versions')).toBe('2.0');
		expect(findActiveVersion('/__versions', '/__versions')).toBeNull();
		expect(findActiveVersion('/guide', '/__versions')).toBeNull();
		expect(stripVersion('/__versions/2.0/guide/a', '/__versions')).toBe('/guide/a');
		expect(stripVersion('/__versions/2.0', '/__versions')).toBe('/');
		expect(stripVersion('/guide', '/__versions')).toBe('/guide');
	});

	it('keeps navigation inside the version', () => {
		expect(withVersion('/guide', '/__versions', '2.0')).toBe('/__versions/2.0/guide');
		expect(withVersion('/', '/__versions', '2.0')).toBe('/__versions/2.0');
		expect(withVersion('/__versions/1.0/guide', '/__versions', '2.0')).toBe('/__versions/1.0/guide');
		expect(withVersion('/guide', '/__versions', null)).toBe('/guide');
	});
});
