/**
 * Address of the page being rendered, for the images and links inside it.
 *
 * Pages compiled by mdsvex (`renderer: mdsvex`) do not know the site base or the docs
 * version they are served from until they run, so they ask for it through the context.
 */
import { getContext, setContext } from 'svelte';
import { pathConfig } from '../MarkdownDocs/common';
import { resolveAssetUrl, resolveSrcset } from '../MarkdownDocs/assetUrls.js';

const KEY = Symbol.for('greg-page');

/**
 * @typedef {{ readonly fileUrl: string, readonly imagePreview: boolean }} PageInfo
 */

/** @param {PageInfo} page */
export const setPage = (page) => setContext(KEY, page);

/** @returns {PageInfo | undefined} */
export const getPage = () => getContext(KEY);

/** Has to be called while a component is being created, like every use of the context. */
export function assetResolver() {
    const page = getPage();
    const dirUrl = () => page?.fileUrl ?? '/';
    return {
        /** @param {string} url */
        url: (url) => resolveAssetUrl(url, dirUrl(), pathConfig.base),
        /** @param {string} srcset */
        srcset: (srcset) => resolveSrcset(srcset, dirUrl(), pathConfig.base),
    };
}
