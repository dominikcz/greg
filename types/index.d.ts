/**
 * TypeScript types for @dominikcz/greg
 */

export type OutlineLevel = false | number | [number, number] | 'deep';
export type OutlineOption = OutlineLevel | { level?: OutlineLevel; label?: string };

export type BadgeSpec = string | { text: string; type?: 'info' | 'tip' | 'warning' | 'danger' | 'custom' };

export type NavItem = {
    text: string;
    link?: string;
    /** Opens the link in a new tab. */
    target?: string;
    /** Nested links rendered as a dropdown menu. */
    items?: NavItem[];
};

export type ThemeableImage =
    | string
    | { src: string; alt?: string }
    | { light: string; dark: string; alt?: string };

export type SocialLinkItem = {
    icon: string | { svg: string };
    link: string;
    ariaLabel?: string;
};

export type SidebarItem = {
    text: string;
    link?: string;
    /** Opens the link in a new tab. */
    target?: string;
    /** Link rel attribute, e.g. 'noopener noreferrer'. */
    rel?: string;
    items?: SidebarItem[];
    /** Auto-generate children from this docs sub-path. */
    auto?: string;
    badge?: BadgeSpec;
    collapsed?: boolean;
};

export type LocaleThemeConfig = {
    nav?: NavItem[];
    sidebar?: 'auto' | SidebarItem[];
    outline?: OutlineOption | boolean;
    /** VitePress-compatible text label for last-modified meta. */
    lastUpdatedText?: string;
    /** VitePress-compatible language switcher aria-label. */
    langMenuLabel?: string;
    /** VitePress-compatible mobile sidebar menu label. */
    sidebarMenuLabel?: string;
    /** VitePress-compatible skip-to-content label. */
    skipToContentLabel?: string;
    /** VitePress-compatible back-to-top aria-label. */
    returnToTopLabel?: string;
    /** VitePress-compatible theme switch group label. */
    darkModeSwitchLabel?: string;
    /** VitePress-compatible light mode toggle title. */
    lightModeSwitchTitle?: string;
    /** VitePress-compatible dark mode toggle title. */
    darkModeSwitchTitle?: string;
    /** VitePress-style search localization map. */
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
                    /** AI knowledge-base (Ask AI tab) localization strings. */
                    ai?: {
                        /** Text for the "Ask AI" tab button. */
                        tabLabel?: string;
                        /** Textarea placeholder. */
                        placeholder?: string;
                        /** Introductory hint shown before the first message. */
                        startText?: string;
                        /** Spinner / in-progress text while AI generates answer. */
                        loadingText?: string;
                        /** Error message shown when the request fails. */
                        errorText?: string;
                        /** Label above the list of cited sources. */
                        sourcesLabel?: string;
                    };
                };
            }
        >;
    };
    /** VitePress-compatible labels above prev/next links. */
    docFooter?: {
        prev?: string | false;
        next?: string | false;
    };
    siteTitle?: string | false;
    logo?: ThemeableImage;
    socialLinks?: SocialLinkItem[];
    editLink?: {
        pattern: string;
        text?: string;
    };
    footer?: {
        message?: string;
        copyright?: string;
    };
    aside?: boolean | 'left';
    /** VitePress-compatible full lastUpdated options. */
    lastUpdated?: {
        text?: string;
        formatOptions?: Intl.DateTimeFormatOptions & { forceLocale?: boolean };
    };
    externalLinkIcon?: boolean;
};

export type LocaleConfig = {
    /** e.g. 'en-US', 'pl-PL' */
    lang?: string;
    /** Text direction for locale, e.g. 'ltr' or 'rtl'. */
    dir?: 'ltr' | 'rtl';
    /** Locale-specific site title (mapped to header title). */
    title?: string;
    description?: string;
    label?: string;
    link?: string;
    themeConfig?: LocaleThemeConfig;
    [key: string]: unknown;
};

export type BranchVersionSource = {
    /** Version identifier used in output paths, e.g. 'latest' or '1.2'. */
    version: string;
    /** Git branch or ref name to read docs from. */
    branch: string;
    /** Optional display title in version selectors/UIs. */
    title?: string;
    /** Relative path to docs directory in that branch. Default: 'docs'. */
    docsDir?: string;
    /** Route prefix used while building this version. Default: '/docs'. */
    srcDir?: string;
};

export type FolderVersionSource = {
    /** Version identifier used in output paths, e.g. 'latest' or '1.2'. */
    version: string;
    /** Relative or absolute directory path containing markdown docs sources. */
    dir: string;
    /** Optional display title in version selectors/UIs. */
    title?: string;
    /** Route prefix used while building this version. Default: '/docs'. */
    srcDir?: string;
};

export type GregVersioningConfig = {
    /** Version source strategy. Default: 'branches'. */
    strategy?: 'branches' | 'folders';
    /** Base output directory for built versions. Default: 'dist/__versions'. */
    outDir?: string;
    /** Hosting root for synced default version output. Default: parent directory of `outDir`. */
    hostOutDir?: string;
    /** Default version or alias used by consumers. */
    default?: string;
    /** Optional URL prefix for version pages in manifest. Default: '/__versions'. */
    pathPrefix?: string;
    /** Alias map, e.g. { latest: '2.1', stable: '2.0' }. */
    aliases?: Record<string, string>;
    /** Optional UI labels/messages for version selector and outdated notice. */
    ui?: {
        /** Label shown next to the versions dropdown. */
        versionMenuLabel?: string;
        /** Header fallback text shown when versions.json cannot be loaded. */
        manifestUnavailableText?: string;
        /** Show header fallback status when versions.json cannot be loaded. Default: true. */
        showManifestUnavailableStatus?: boolean;
        /** Outdated notice text. Use placeholders: {current}, {default}. */
        outdatedVersionMessage?: string;
        /** Button label in outdated notice. */
        outdatedVersionActionLabel?: string;
    };
    /** Locale-specific versioning UI overrides, keyed by locale path (e.g. '/', '/pl/'). */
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
    /** Branch-based version sources. */
    branches?: BranchVersionSource[];
    /** Folder-based version sources. */
    folders?: FolderVersionSource[];
    /**
     * For folder strategy: discover versions under this directory when `folders`
     * is omitted. Each direct child folder is treated as one version id.
     * Default: 'versions'.
     */
    foldersDir?: string;
    /**
     * For branch strategy: cache directory for extracted docs snapshots.
     * Default: '.greg/version-cache'.
     */
    branchCacheDir?: string;
};

/** Custom AI persona definition. */
export type AiCharacterConfig = {
    /** Unique identifier (used as `character` param in API calls). */
    id: string;
    /** Display name shown in the character selector. */
    name: string;
    /** Emoji, short string, or image URL shown in the character selector and chat messages. */
    icon: string;
    /** Short description visible in the selector tooltip. */
    description?: string;
    /** System prompt injected at the start of every conversation for this persona. */
    systemPrompt: string;
};

/** SQLite store configuration (`search.ai.sqlite`). */
export type SqliteStoreConfig = {
    /** Path to the SQLite database file. Default: 'docs.db'. */
    dbPath?: string;
    /**
     * Embedding vector dimensions. Required for vector search.
     * Common values: 1536 (OpenAI text-embedding-3-small), 768 (nomic-embed-text).
     * Omit or set to 0 for BM25-only mode.
     */
    embeddingDimensions?: number;
    /** Texts per embedding API call. Default: 64. */
    embeddingBatchSize?: number;
    /**
     * BM25 weight in hybrid ranking (0–1). Default: 0.3.
     * Vector weight = 1 − bm25Weight. Only relevant with vector search.
     */
    bm25Weight?: number;
};

/** RAG / AI knowledge-base configuration (`search.ai`). */
export type AiConfig = {
    /**
     * Enable the AI knowledge base feature.
     * When true an "Ask AI" tab appears in the search modal.
     * Default: false.
     */
    enabled?: boolean;
    /** LLM provider. Default: 'ollama'. */
    provider?: 'ollama' | 'openai' | 'custom';
    /** Ollama-specific options (used when `provider === 'ollama'`). */
    ollama?: {
        /** Base URL of the Ollama HTTP API. Default: 'http://localhost:11434'. */
        baseUrl?: string;
        /** Chat completion model name. Default: 'llama3.2'. */
        model?: string;
        /** Embedding model name. Default: 'nomic-embed-text'. */
        embeddingModel?: string;
    };
    /** OpenAI-compatible API options (used when `provider === 'openai'`). */
    openai?: {
        /** Chat completion model name. Default: 'gpt-4o-mini'. */
        model?: string;
        /** Embedding model name. Default: 'text-embedding-3-small'. */
        embeddingModel?: string;
        /** Override base URL for compatible APIs (Groq, Together, llama.cpp, …). */
        baseUrl?: string;
        /**
         * API key. Prefer setting `GREG_OPENAI_API_KEY` env var instead of
         * putting the key in config (which risks committing it to VCS).
         */
        apiKey?: string;
    };
    /**
     * Custom LLM provider function (used when `provider === 'custom'`).
     * Receives the message array and optional options, must return a string.
     */
    customProvider?: (messages: Array<{ role: string; content: string }>, options?: Record<string, unknown>) => Promise<string>;
    /** Chunk store backend. Default: 'memory' (BM25, zero dependencies). */
    store?: 'memory' | 'sqlite';
    /** SQLite store options (used when `store === 'sqlite'`). */
    sqlite?: SqliteStoreConfig;
    /**
     * Which built-in character IDs to include.
     * Default: all five built-in characters are active.
     * Built-in IDs: 'professional', 'friendly', 'pirate', 'sensei', 'concise'.
     */
    characters?: string[];
    /** Default character ID shown in the selector on first open. Default: 'professional'. */
    defaultCharacter?: string;
    /** Additional user-defined AI characters merged with the built-in ones. */
    customCharacters?: AiCharacterConfig[];
    /** Document chunking settings. */
    chunking?: {
        /** Maximum characters per chunk. Default: 1800. */
        maxChunkSize?: number;
        /** Overlap in characters between consecutive chunks. Default: 120. */
        overlap?: number;
    };
    /**
     * URL of the standalone AI server (for production deployments).
     * Example: 'http://localhost:3200/api/ai'
     * When omitted, the dev/preview Vite plugin serves the AI API in-process.
     */
    serverUrl?: string;
};

export type GregConfig = {
    /** VitePress-compatible base public path (e.g. '/docs/'). Default: '/'. */
    base?: string;
    /** VitePress-compatible build output directory. Default: 'dist'. */
    outDir?: string;
    /**
     * Physical docs source directory (or directories), relative to project root.
     * - String: single folder, e.g. `'docs'`
     * - Array: multiple folders scanned and merged, e.g. `['docs', 'extra-docs']`
     * Default: `'docs'`
     */
    srcDir?: string | string[];
    /** Version badge shown in the header. Empty string = hidden. */
    version?: string;
    /** Site title shown in the header. */
    mainTitle?: string;
    /** Render markdown images as thumbnails with click-to-preview overlay. Default: true. */
    markdownImagePreview?: boolean;
    /** Runtime syntax highlighting options. */
    shiki?: {
        /** Additional language ids loaded by Shiki runtime (e.g. ['rust', 'go']). */
        extraLangs?: string[];
    };
    /**
     * VitePress-compatible outline setting.
     *   false       – disable outline
     *   2           – h2 only
     *   [2, 3]      – h2 and h3 (default)
     *   'deep'      – h2–h6
     *   { level: [2,3], label: 'On this page' }
     */
    outline?: OutlineOption | boolean;
    /** Default mermaid diagram theme. */
    mermaidTheme?: string;
    /** Carbon Ads configuration. */
    carbonAds?: { code: string; placement: string } | null;
    /** Show breadcrumb navigation above content (doc layout only). Default: true. */
    breadcrumb?: boolean;
    /** Show a "Back to top" button. Default: true. */
    backToTop?: boolean;
    /**
     * Widest the content of a page may get, as a CSS length, e.g. '1200px'.
     * On larger screens it is centred. The home page has its own limit.
     * Default: no limit.
     */
    contentMaxWidth?: string;
    /**
     * Widest an image in the content may get, as a CSS length, e.g. '900px'.
     * The preview opened with a click is not limited. Default: no limit.
     */
    imageMaxWidth?: string;
    /**
     * Show last-modified date below content.
     *   true  – default format, browser locale
     *   object – full control: { text?, locale?, formatOptions? }
     */
    lastModified?: boolean | { text?: string; locale?: string; formatOptions?: Intl.DateTimeFormatOptions };
    /**
     * Top navigation bar items (VitePress-compatible).
     * Rendered between the site title and the search/theme controls.
     */
    nav?: NavItem[];

    /**
     * VitePress-compatible locale map.
     * Example keys: '/', '/pl/', '/de/'.
     * Locale root path is resolved relative to `srcDir`.
     */
    locales?: Record<string, LocaleConfig>;

    /**
     * VitePress-compatible i18n routing behavior.
     * true (default): switch locale while preserving relative page path when possible.
     * false: switch locale to locale root.
     */
    i18nRouting?: boolean;

    /** VitePress-compatible language switcher aria-label. */
    langMenuLabel?: string;
    /** VitePress-compatible mobile sidebar menu label. */
    sidebarMenuLabel?: string;
    /** VitePress-compatible skip-to-content label. */
    skipToContentLabel?: string;
    /** VitePress-compatible back-to-top aria-label. */
    returnToTopLabel?: string;
    /** VitePress-compatible theme switch group label. */
    darkModeSwitchLabel?: string;
    /** VitePress-compatible light mode toggle title. */
    lightModeSwitchTitle?: string;
    /** VitePress-compatible dark mode toggle title. */
    darkModeSwitchTitle?: string;
    /** VitePress-compatible labels above prev/next links. */
    docFooter?: {
        prev?: string | false;
        next?: string | false;
    };
    siteTitle?: string | false;
    logo?: ThemeableImage;
    socialLinks?: SocialLinkItem[];
    editLink?: {
        pattern: string;
        text?: string;
    };
    footer?: {
        message?: string;
        copyright?: string;
    };
    aside?: boolean | 'left';
    /** VitePress-compatible full lastUpdated options. */
    lastUpdated?: {
        text?: string;
        formatOptions?: Intl.DateTimeFormatOptions & { forceLocale?: boolean };
    };
    externalLinkIcon?: boolean;

    /** Search mode and fuzzy matching tuning. */
    search?: {
        /** Search backend mode. */
        provider?: 'server' | 'local' | 'none';
        /** Endpoint used when provider is 'server'. */
        serverUrl?: string;
        /** Fuzzy matching settings for local/dev/prod search backends. */
        fuzzy?: {
            /** Fuse threshold (0..1), lower = stricter. Default: 0.35 */
            threshold?: number;
            /** Minimum contiguous match length. Default: 3 */
            minMatchCharLength?: number;
            /** Ignore match position in text. Default: true */
            ignoreLocation?: boolean;
        };
        /** Standalone `greg search-server` performance tuning options. */
        server?: {
            /** Preload all shard indexes on startup. Default: true */
            preloadShards?: boolean;
            /** Max number of shard Fuse indexes kept in memory. */
            maxLoadedShards?: number;
            /** Number of candidate shards searched first per query. Default: 6 */
            shardCandidates?: number;
        };
        /** AI knowledge-base (RAG) configuration. */
        ai?: AiConfig;
    };

    /**

    /**
     * Sidebar configuration.
     *   'auto'      – generate sidebar from docs folder structure (default)
     *   SidebarItem[] – manual tree, optionally with auto sub-sections
     */
    sidebar?: 'auto' | SidebarItem[];
    /** Multi-version docs build configuration. */
    versioning?: GregVersioningConfig;
    /** PDF books printed by `greg pdf` (see the PDF Export guide). */
    pdf?: PdfConfig;
    /**
     * Generated chapter/section numbers (site and PDF books). Page numbers follow the
     * sidebar order; headings inside a page continue the page number. `sidebar: false`
     * keeps sidebar labels unnumbered. Empty links (`[](/page)`) render the target number.
     */
    numbering?: boolean | { depth?: number; format?: '1.' | '1.1'; sidebar?: boolean };
    [key: string]: unknown;
};

/** Header/footer slot templates. Tokens: {title} {subtitle} {author} {version} {date} {chapter} {page} {pages}. */
export type PdfMarginSlots = { left?: string; center?: string; right?: string };

export type PdfPageConfig = {
    /** Paper size. Default: 'A4'. */
    size?: 'A3' | 'A4' | 'A5' | 'B5' | 'Letter' | 'Legal' | { width: string; height: string };
    orientation?: 'portrait' | 'landscape';
    /** CSS margin shorthand. Default: '20mm 18mm'. */
    margin?: string;
    /** Duplex printing: left-hand pages swap left/right margins and header/footer slots. */
    mirrorMargins?: boolean;
    header?: PdfMarginSlots | false;
    /** Default (when neither header nor footer is set): `{ center: '{page} / {pages}' }`. */
    footer?: PdfMarginSlots | false;
    /** Pages without header/footer. Default: ['cover', 'toc', 'part']. */
    plainPages?: Array<'cover' | 'toc' | 'part'>;
};

/** One entry of `PdfBookConfig.content`, expanded into pages in order. */
export type PdfContentItem =
    /** Route ('/guide/routing') or file relative to the docs folder ('guide/routing.md'). */
    | string
    | { page: string; title?: string; level?: number }
    /** `true` = the whole sidebar; a string selects a branch by labels joined with '>'. */
    | { sidebar: true | string; groups?: 'parts' | 'flatten'; exclude?: string | string[] }
    | { glob: string | string[]; exclude?: string | string[]; sort?: 'natural' | 'sidebar' | 'title' | 'order' }
    | { part: string; items: PdfContentItem[]; intro?: string };

export type PdfBookConfig = {
    title?: string;
    subtitle?: string;
    author?: string;
    /** Default: GregConfig.version. */
    version?: string;
    /** Fixed value of {date}; default: today formatted with `dateFormat`. */
    date?: string;
    /** YYYY / MM / DD placeholders. Default: 'YYYY-MM-DD'. */
    dateFormat?: string;
    /** Output file (relative to the project). Default: `<outDir>/pdf/<bookId>.pdf`. */
    output?: string;
    /** Default: 'sidebar'. */
    content?: 'sidebar' | PdfContentItem[];
    /** Markdown file relative to the docs folder; tokens are replaced. */
    cover?: string | false;
    /** Last page(s) of the book, like `cover`. */
    backCover?: string | false;
    /** Locale key from `locales` ('/pl/') — sidebar, docs root and language of the book. Default: root locale. */
    locale?: string;
    toc?: false | { title?: string; depth?: number; pageNumbers?: boolean };
    /** Default: the site `numbering`. `{ depth, format }` — numbers from the book structure. */
    numbering?: boolean | { depth?: number; format?: '1.' | '1.1' };
    /** 'auto' aligns the first heading of each page with its level in the book. Default: 'auto'. */
    headingShift?: number | 'auto';
    /** Level-1 chapters start on a new page (true), a right-hand page ('right'), every page ('all') or none (false). Default: true. */
    chapterBreak?: boolean | 'all' | 'right';
    page?: PdfPageConfig;
    /** Extra stylesheet(s) relative to the docs folder, loaded after the print theme. */
    css?: string | string[];
    /** Links to pages outside the book. Default: 'site-url' (needs `siteUrl`, otherwise plain text). */
    externalPageLinks?: 'site-url' | 'text' | 'error';
    /** Public URL of the site, used for links to pages outside the book. */
    siteUrl?: string;
};

export type PdfConfig = {
    /** Settings shared by all books. */
    defaults?: PdfBookConfig;
    /** Books keyed by id (`greg pdf <id>`, `/__pdf/<id>`). Without books one `default` book is printed. */
    books?: Record<string, PdfBookConfig>;
};

/**
 * `pdf` field of a page's frontmatter: `false` excludes the page from every book, or
 * an object with per-page settings.
 */
export type PdfPageFrontmatter = false | {
    include?: boolean;
    /** Only in these books. */
    books?: string[];
    /** Title in the PDF table of contents. */
    title?: string;
    /** No chapter number in PDF (frontmatter `numbered: false` affects site and PDF). */
    numbered?: boolean;
    /** Page break around this page; overrides `chapterBreak`. */
    break?: 'before' | 'after' | 'avoid' | 'none';
    /** Print this page on landscape sheets. */
    landscape?: boolean;
};
