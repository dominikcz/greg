/**
 * Addresses inside a site that has several versions of the docs.
 *
 * Everything here works on paths without the site base, so the same rules apply to a site
 * at `/` and to one at `/project/`.
 */
import { DEFAULT_PATH_PREFIX } from './versioningDefaults.js';

/** @param {string} value */
function normalize(value) {
    return '/' + String(value || '').trim().replace(/^\/+|\/+$/g, '');
}

/**
 * Removes the site base; only a whole segment counts, so `/docs` is not found in `/docs-old`.
 * @param {string} path
 * @param {string} base
 */
export function stripBase(path, base) {
    const cleanBase = String(base || '/').replace(/\/+$/, '');
    if (!cleanBase) return path;
    if (path === cleanBase) return '/';
    return path.startsWith(cleanBase + '/') ? path.slice(cleanBase.length) : path;
}

/**
 * The prefix of all versions. A configured one may include the site base, like the paths in
 * `versions.json` do.
 * @param {string | undefined} pathPrefix
 * @param {string} base
 */
export function resolveVersionPrefix(pathPrefix, base) {
    const prefix = normalize(stripBase(normalize(pathPrefix || DEFAULT_PATH_PREFIX), base));
    return prefix === '/' ? DEFAULT_PATH_PREFIX : prefix;
}

/**
 * @param {string} path
 * @param {string} prefix
 * @returns {string | null}
 */
export function findActiveVersion(path, prefix) {
    if (!path.startsWith(prefix + '/')) return null;
    return path.slice(prefix.length + 1).split('/')[0] || null;
}

/**
 * @param {string} path
 * @param {string} prefix
 */
export function stripVersion(path, prefix) {
    const version = findActiveVersion(path, prefix);
    return normalize(version ? path.slice(prefix.length + 1 + version.length) : path);
}

/**
 * Puts a docs path into the version being read, unless it names a version already.
 * @param {string} path
 * @param {string} prefix
 * @param {string | null} version
 */
export function withVersion(path, prefix, version) {
    const target = normalize(path);
    if (!version || target === prefix || findActiveVersion(target, prefix)) return target;
    return normalize(`${prefix}/${version}${target}`);
}
