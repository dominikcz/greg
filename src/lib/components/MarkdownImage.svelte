<!-- A Markdown image on a page compiled by mdsvex; other pages use MarkdownImagePreview directly. -->
<script lang="ts">
    import MarkdownImagePreview from "./MarkdownImagePreview.svelte";
    import { assetResolver, getPage } from "./pageAssets.js";

    type Props = {
        src: string;
        alt?: string;
        title?: string;
        width?: number | string;
        height?: number | string;
        [attribute: string]: unknown;
    };

    let { src, alt = "", ...rest }: Props = $props();

    const page = getPage();
    const assets = assetResolver();
</script>

{#if page?.imagePreview}
    <MarkdownImagePreview {...rest} src={assets.url(src)} {alt} />
{:else}
    <img {...rest} src={assets.url(src)} {alt} />
{/if}
