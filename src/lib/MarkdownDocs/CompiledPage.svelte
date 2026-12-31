<!-- Renders a page compiled by mdsvex and tells its content where it is served from. -->
<script lang="ts">
    import type { Component } from "svelte";
    import { setPage } from "../components/pageAssets.js";
    import { pathConfig } from "./common";
    import { resolveLinkUrl } from "./remarkImportsBrowser.js";

    type Props = {
        page: Component;
        /** URL of the .md file. */
        fileUrl: string;
        /** Docs URL prefix, including the site base. */
        docsPrefix: string;
        imagePreview: boolean;
    };

    let { page: Page, fileUrl, docsPrefix, imagePreview }: Props = $props();

    setPage({
        get fileUrl() {
            return fileUrl;
        },
        get imagePreview() {
            return imagePreview;
        },
    });

    /** Clicks are handled by the router; this is for opening links in a new tab. */
    function resolveLinks(root: HTMLElement) {
        const dirUrl = fileUrl.replace(/[^/]*$/, "");
        for (const link of root.querySelectorAll<HTMLAnchorElement>("a[href]")) {
            const href = link.getAttribute("href")!;
            if (link.target && link.target !== "_self") continue;
            link.setAttribute("href", resolveLinkUrl(href, dirUrl, docsPrefix, pathConfig.base));
        }
    }
</script>

<div class="markdown-renderer markdown-body" {@attach resolveLinks}>
    <Page />
</div>
