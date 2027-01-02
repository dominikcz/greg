/// <reference types="vite/client" />

declare module 'virtual:greg-frontmatter' {
    type HeroAction = { theme?: 'brand' | 'alt'; text: string; link: string; target?: string; rel?: string };
    type FeatureItem = { icon?: string | { src: string; alt?: string }; title: string; details?: string };
    type BadgeSpec = string | { text: string; type?: string };
    type OutlineLevel = false | number | [number, number] | 'deep';
    type OutlineOption = OutlineLevel | { level?: OutlineLevel; label?: string };
    type FrontmatterEntry = {
        title?: string;
        order?: number;
        layout?: 'doc' | 'home' | 'page';
        /** Written into the page by `greg build:static`. Default: its first paragraph. */
        description?: string;
        /** `mdsvex` compiles the page as a Svelte component. */
        renderer?: 'runtime' | 'mdsvex';
        hero?: {
            name?: string;
            text?: string;
            tagline?: string;
            image?: unknown;
            actions?: HeroAction[];
        };
        features?: FeatureItem[];
        /** Per-page outline level. `false` disables the outline for this page. */
        outline?: OutlineOption | boolean;
        /** Badge shown next to the page name in the sidebar. */
        badge?: BadgeSpec;
        /** Override the auto-generated Previous page link. `false` hides it. */
        prev?: false | { text: string; link: string };
        /** Override the auto-generated Next page link. `false` hides it. */
        next?: false | { text: string; link: string };
        /** ISO 8601 timestamp of the file's last modification (set by vitePluginFrontmatter). */
        _mtime?: string;
        [key: string]: unknown;
    };
    const frontmatters: Record<string, FrontmatterEntry>;
    export default frontmatters;
}

declare module 'virtual:greg-compiled-pages' {
    /** Loaders of the pages with `renderer: mdsvex`, by the same keys as the frontmatter. */
    const compiledPages: Record<string, () => Promise<{ default: import('svelte').Component }>>;
    export default compiledPages;
}

declare module 'virtual:greg-config' {
    type OutlineLevel = false | number | [number, number] | 'deep';
    type OutlineOption = OutlineLevel | { level?: OutlineLevel; label?: string };
    type SidebarItem = { text: string; link?: string; items?: SidebarItem[]; auto?: string; badge?: string | { text: string; type?: string } };
    type LocaleThemeConfig = {
        nav?: NavItem[];
        sidebar?: 'auto' | SidebarItem[];
        outline?: OutlineOption | boolean;
        lastUpdatedText?: string;
        langMenuLabel?: string;
        sidebarMenuLabel?: string;
        skipToContentLabel?: string;
        returnToTopLabel?: string;
        darkModeSwitchLabel?: string;
        lightModeSwitchTitle?: string;
        darkModeSwitchTitle?: string;
        search?: {
            locales?: Record<
                string,
                {
                    button?: {
                        buttonText?: string;
                        buttonAriaLabel?: string;
                    };
                    modal?: {
                        noResultsText?: string;
                        footer?: {
                            selectText?: string;
                            navigateText?: string;
                            closeText?: string;
                        };
                        searchBox?: {
                            placeholder?: string;
                        };
                        startScreen?: {
                            noRecentSearchesText?: string;
                        };
                        errorScreen?: {
                            titleText?: string;
                        };
                        loadingScreen?: {
                            loadingText?: string;
                        };
                    };
                }
            >;
        };
        docFooter?: {
            prev?: string | false;
            next?: string | false;
        };
        siteTitle?: string | false;
        logo?: string | { src: string; alt?: string } | { light: string; dark: string; alt?: string };
        socialLinks?: { icon: string | { svg: string }; link: string; ariaLabel?: string }[];
        editLink?: { pattern: string; text?: string };
        footer?: { message?: string; copyright?: string };
        aside?: boolean | 'left';
        lastUpdated?: {
            text?: string;
            formatOptions?: Intl.DateTimeFormatOptions & { forceLocale?: boolean };
        };
        externalLinkIcon?: boolean;
    };
    type LocaleConfig = {
        lang?: string;
        dir?: 'ltr' | 'rtl';
        title?: string;
        description?: string;
        label?: string;
        link?: string;
        themeConfig?: LocaleThemeConfig;
        [key: string]: unknown;
    };
    type NavItem = {
        text: string;
        link?: string;
        target?: string;
        items?: NavItem[];
    };
    type BranchVersionSource = {
        version: string;
        branch: string;
        title?: string;
        docsDir?: string;
        srcDir?: string;
    };
    type FolderVersionSource = {
        version: string;
        dir: string;
        title?: string;
        srcDir?: string;
    };
    type GregVersioningConfig = {
        strategy?: 'branches' | 'folders';
        outDir?: string;
        hostOutDir?: string;
        default?: string;
        pathPrefix?: string;
        aliases?: Record<string, string>;
        ui?: {
            versionMenuLabel?: string;
            manifestUnavailableText?: string;
            showManifestUnavailableStatus?: boolean;
            outdatedVersionMessage?: string;
            outdatedVersionActionLabel?: string;
        };
        locales?: Record<
            string,
            {
                ui?: {
                    versionMenuLabel?: string;
                    manifestUnavailableText?: string;
                    outdatedVersionMessage?: string;
                    outdatedVersionActionLabel?: string;
                };
            }
        >;
        branches?: BranchVersionSource[];
        folders?: FolderVersionSource[];
        foldersDir?: string;
        branchCacheDir?: string;
    };
    type GregConfig = {
        base?: string;
        outDir?: string;
        /** VitePress-compatible: physical docs source directory, relative to project root. Default: `'docs'` */
        srcDir?: string;
        /** VitePress-compatible: glob patterns to exclude from docs source. Default: `[]` */
        srcExclude?: string[];
        /** URL prefix for the docs section (e.g. `'documentation'` → `…/documentation/guide`). Default: `''` (root). */
        docsBase?: string;
        version?: string;
        mainTitle?: string;
        /** Sync browser tab title with active page title. Default: true. */
        useDynamicPageTitle?: boolean;
        /** Render markdown images as thumbnails with click-to-preview overlay. Default: true. */
        markdownImagePreview?: boolean;
        /** Runtime syntax highlighting options. */
        shiki?: {
            /** Additional language ids loaded by Shiki runtime (e.g. ['rust', 'go']). */
            extraLangs?: string[];
        };
        outline?: OutlineOption | boolean;
        mermaidTheme?: string;
        carbonAds?: { code: string; placement: string };
        breadcrumb?: boolean;
        backToTop?: boolean;
        /** Widest the content may get, as a CSS length. Default: no limit. */
        contentMaxWidth?: string;
        /** Widest an image in the content may get, as a CSS length. Default: no limit. */
        imageMaxWidth?: string;
        /** `true` = show with default format; object = `{ text?, locale?, formatOptions? }` for full control. */
        lastModified?: boolean | { text?: string; locale?: string; formatOptions?: Intl.DateTimeFormatOptions };
        i18nRouting?: boolean;
        langMenuLabel?: string;
        sidebarMenuLabel?: string;
        skipToContentLabel?: string;
        returnToTopLabel?: string;
        darkModeSwitchLabel?: string;
        lightModeSwitchTitle?: string;
        darkModeSwitchTitle?: string;
        docFooter?: {
            prev?: string | false;
            next?: string | false;
        };
        siteTitle?: string | false;
        logo?: string | { src: string; alt?: string } | { light: string; dark: string; alt?: string };
        socialLinks?: { icon: string | { svg: string }; link: string; ariaLabel?: string }[];
        editLink?: { pattern: string; text?: string };
        footer?: { message?: string; copyright?: string };
        aside?: boolean | 'left';
        lastUpdated?: {
            text?: string;
            formatOptions?: Intl.DateTimeFormatOptions & { forceLocale?: boolean };
        };
        externalLinkIcon?: boolean;
        search?: {
            provider?: 'server' | 'local' | 'none';
            serverUrl?: string;
            fuzzy?: {
                threshold?: number;
                minMatchCharLength?: number;
                ignoreLocation?: boolean;
            };
            server?: {
                preloadShards?: boolean;
                maxLoadedShards?: number;
                shardCandidates?: number;
            };
        };
        locales?: Record<string, LocaleConfig>;
        sidebar?: 'auto' | SidebarItem[];
        versioning?: GregVersioningConfig;
        [key: string]: unknown;
    };
    const config: GregConfig;
    export default config;
}
