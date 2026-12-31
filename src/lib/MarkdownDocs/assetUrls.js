/**
 * URLs of images and other media referenced from Markdown.
 *
 * - `/logo.svg` is a file from `public/`, served under the site `base`;
 * - `./images/a.png` is relative to the Markdown file, not to the page address.
 *
 * Prefixing is idempotent: an address that already starts with `base` stays as it is.
 */
import { resolveRelativeUrl } from '../pdf/rehypePdfChapter.js';

const MEDIA_TAG_RE = /<(?:img|source|video|audio|track|embed|Image|greg-image)\b(?:"[^"]*"|'[^']*'|[^'">])*>/g;
const URL_ATTR_RE = /(\s(?:src|dark|poster)\s*=\s*)(["'])(.*?)\2/gis;
const SRCSET_ATTR_RE = /(\ssrcset\s*=\s*)(["'])(.*?)\2/gis;
const IMAGE_TAG_RE = /<Image(\s(?:"[^"]*"|'[^']*'|[^'">])*?)?\s*(\/?)>/g;
const LITERAL_ATTR_RE = /=\{\s*(["']?)([^{}"']*)\1\s*\}/g;

/**
 * Puts the site base in front of a root-relative URL; other URLs are returned unchanged.
 * @param {string} url
 */
export function prefixBase(url, base = '/') {
    const cleanBase = String(base || '/').replace(/\/+$/, '');
    if (!cleanBase || !url.startsWith('/') || url.startsWith('//')) return url;
    if (url === cleanBase || url.startsWith(cleanBase + '/')) return url;
    return cleanBase + url;
}

/**
 * @param {string} url
 * @param {string} dirUrl address of the directory with the Markdown file, ending with `/`
 */
export function resolveAssetUrl(url, dirUrl, base = '/') {
    const value = String(url ?? '').trim();
    if (value.startsWith('/')) return prefixBase(value, base);
    return resolveRelativeUrl(value, dirUrl);
}

/**
 * @param {string} srcset
 * @param {string} dirUrl
 */
export function resolveSrcset(srcset, dirUrl, base = '/') {
    return srcset
        .trim()
        .split(/\s*,\s+/)
        .map((/** @type {string} */ candidate) => {
            const [url, ...descriptor] = candidate.split(/\s+/);
            return [resolveAssetUrl(url, dirUrl, base), ...descriptor].join(' ');
        })
        .join(', ');
}

/**
 * Replaces the addresses in media tags of a raw HTML fragment with what `map` returns,
 * quotes included; `null` leaves the attribute as it is. `quote` is the one used in the source.
 * @param {string} html
 * @param {(name: 'url' | 'srcset', value: string, quote: string) => string | null} map
 */
export function mapMediaAttributes(html, map) {
    const replace = (/** @type {'url' | 'srcset'} */ name) =>
        (/** @type {string} */ match, /** @type {string} */ attr, /** @type {string} */ quote, /** @type {string} */ value) => {
            const mapped = map(name, value, quote);
            return mapped === null ? match : attr + mapped;
        };
    return String(html).replace(MEDIA_TAG_RE, (tag) =>
        tag.replace(URL_ATTR_RE, replace('url')).replace(SRCSET_ATTR_RE, replace('srcset')),
    );
}

/**
 * Resolves the addresses of media tags in a fragment of raw HTML.
 * @param {string} html
 * @param {string} dirUrl
 */
export function rewriteHtmlAssetUrls(html, dirUrl, base = '/') {
    return mapMediaAttributes(html, (name, value, quote) => {
        const resolved = name === 'srcset' ? resolveSrcset(value, dirUrl, base) : resolveAssetUrl(value, dirUrl, base);
        return quote + resolved + quote;
    });
}

/**
 * Renames `<Image>` to `<greg-image>`. HTML parsers turn an `image` tag into a plain `img`,
 * so under its own name the component would never be found and mounted. Unknown elements
 * cannot be self-closing either, hence the explicit end tag.
 * @param {string} html
 */
export function renameImageTags(html) {
    return String(html)
        .replace(IMAGE_TAG_RE, (_m, attrs = '', selfClosing) =>
            `<greg-image${attrs.replace(LITERAL_ATTR_RE, '="$2"')}>${selfClosing ? '</greg-image>' : ''}`)
        .replace(/<\/Image\s*>/g, '</greg-image>');
}
