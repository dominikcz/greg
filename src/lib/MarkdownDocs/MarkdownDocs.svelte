<script lang="ts">
    import { onMount, tick, type Snippet } from "svelte";
    import DocsNavigation from "./DocsNavigation.svelte";
    import DrawerNav from "./DrawerNav.svelte";
    import DocsSiteHeader from "./DocsSiteHeader.svelte";
    import SearchModal from "./SearchModal.svelte";
    import Spinner from "./../spinner/spinner.svelte";
    import {
        prepareMenu,
        flattenMenu,
        getPrevNext,
        getBreadcrumbItems,
        parseSidebarConfig,
    } from "./docsUtils";
    import "./../scss/greg.scss";
    import { setPortalsContext } from "./../portal";
    import CarbonAds from "../components/CarbonAds.svelte";
    import Outline from "./Outline.svelte";
    import { useRouter } from "./useRouter.svelte";
    import { scrollToAnchor } from "./anchorScroll.js";
    import { resolveBook } from "../pdf/resolveBook.js";
    import {
        buildRefTargets,
        computePageNumbers,
        createRefResolver,
        formatNumber,
        normalizeNumbering,
        rehypeNumbering,
        routeKey,
    } from "./numbering.js";
    import { useSplitter } from "./useSplitter.svelte";
    import { handleCodeGroupClick, handleCodeGroupKeydown } from "./codeGroup";
    import allFrontmatters from "virtual:greg-frontmatter";
    import MarkdownRenderer from "./MarkdownRenderer.svelte";
    import CompiledPage from "./CompiledPage.svelte";
    import compiledPages from "virtual:greg-compiled-pages";
    import AiChat from "./AiChat.svelte";
    import LayoutHome from "./layouts/LayoutHome.svelte";
    import BackToTop from "./BackToTop.svelte";
    import Breadcrumb from "./Breadcrumb.svelte";
    import PrevNext from "./PrevNext.svelte";
    import VersionOutdatedNotice from "./VersionOutdatedNotice.svelte";
    import EllipsisVertical from "@lucide/svelte/icons/ellipsis-vertical";
    import gregConfig from "virtual:greg-config";
    import {
        type LocaleConfig,
        getLocaleEntries,
        getLocaleSwitchItems,
        normalizeLocaleKey,
        resolveLocaleForPath,
        resolveOutline,
    } from "./localeUtils";
    import { setDocsHref } from "./docsHref";
    import { withBase, withBaseImage, withoutBase, normalizePath as normalizeSrcDir, pathConfig } from "./common";
    import {
        findActiveVersion,
        resolveVersionPrefix,
        stripVersion,
        withVersion,
    } from "./versionPaths.js";

    type CarbonAdsOptions = {
        code: string;
        placement: string;
    };

    type OutlineLevel = false | number | [number, number] | "deep";
    type OutlineOption =
        | OutlineLevel
        | { level?: OutlineLevel; label?: string };

    type BadgeSpec = string | { text: string; type?: string };
    type ThemeableImage =
        | string
        | { src: string; alt?: string }
        | { light: string; dark: string; alt?: string };
    type SocialLinkItem = {
        icon: string | { svg: string };
        link: string;
        ariaLabel?: string;
    };
    type SidebarItem = {
        text: string;
        link?: string;
        items?: SidebarItem[];
        auto?: string;
        badge?: BadgeSpec;
    };

    type TopNavItem = {
        text: string;
        link?: string;
        target?: string;
        items?: {
            text: string;
            link?: string;
            target?: string;
            items?: { text: string; link?: string; target?: string }[];
        }[];
    };

    type Props = {
        srcDir?: string;
        docsBase?: string;
        children?: Snippet;
        version?: string;
        mainTitle?: string;
        /** Keep browser tab title in sync with active page title. Default: true. */
        useDynamicPageTitle?: boolean;
        carbonAds?: CarbonAdsOptions;
        /** VitePress-compatible outline option. false = disabled, [2,3] = default. */
        outline?: OutlineOption | boolean;
        /**
         * Key of the active Mermaid diagram theme.
         * Built-in values: `'material'` (default).
         */
        mermaidTheme?: string;
        /**
         * Extra (or override) Mermaid theme configs keyed by theme name.
         * Merged on top of the built-in themes inside MarkdownRenderer.
         */
        mermaidThemes?: Record<string, Record<string, unknown>>;
        /** Show breadcrumb navigation above content (doc layout only). */
        breadcrumb?: boolean;
        /** Show Back To Top button. */
        backToTop?: boolean;
        /** Widest the content may get, as a CSS length. Default: no limit. */
        contentMaxWidth?: string;
        /** Widest an image in the content may get, as a CSS length. Default: no limit. */
        imageMaxWidth?: string;
        /** Show the file's last-modified date below content (doc layout only).
         * `true`  ďż˝ uses default format `{ dateStyle: 'medium' }` and browser locale.
         * Object  ďż˝ `{ text?, locale?, formatOptions? }` for full control.
         */
        lastModified?:
            | boolean
            | {
                  text?: string;
                  locale?: string;
                  formatOptions?: Intl.DateTimeFormatOptions;
              };
        /**
         * Sidebar tree configuration.
         * `'auto'` (default) ďż˝ generated from the docs folder structure.
         * Pass an array of `SidebarItem` objects to define the sidebar manually;
         * items with an `auto` path have their children auto-generated.
         */
        sidebar?: "auto" | SidebarItem[];
        /** Top navigation bar items. */
        nav?: TopNavItem[];
        /** VitePress-compatible i18n routing behavior for locale switcher. */
        i18nRouting?: boolean;
        /** VitePress-compatible language switcher aria-label. */
        langMenuLabel?: string;
        /** VitePress-compatible mobile sidebar menu label. */
        sidebarMenuLabel?: string;
        /** VitePress-compatible skip-to-content label. */
        skipToContentLabel?: string;
        /** VitePress-compatible back-to-top aria-label. */
        returnToTopLabel?: string;
        /** VitePress-compatible appearance switcher label. */
        darkModeSwitchLabel?: string;
        /** VitePress-compatible title for light mode button. */
        lightModeSwitchTitle?: string;
        /** VitePress-compatible title for dark mode button. */
        darkModeSwitchTitle?: string;
        /** VitePress-compatible previous/next labels. */
        docFooter?: {
            prev?: string | false;
            next?: string | false;
        };
        externalLinkIcon?: boolean;
        siteTitle?: string | false;
        logo?: ThemeableImage;
        socialLinks?: SocialLinkItem[];
        editLink?: { pattern: string; text?: string };
        footer?: { message?: string; copyright?: string };
        aside?: boolean | "left";
        lastUpdated?: {
            text?: string;
            formatOptions?: Intl.DateTimeFormatOptions & { forceLocale?: boolean };
        };
        /**
         * Custom search provider.
         * `(query: string, limit?: number) => Promise<SearchResult[]>`
         * Overrides greg.config.js ďż˝ search.provider when set.
         * The function must return objects matching the SearchResult shape:
         * { id, title, titleHtml, sectionTitle, sectionTitleHtml?, sectionAnchor, excerptHtml, score }
         */
        searchProvider?: (query: string, limit?: number) => Promise<any[]>;
        /** Render markdown images as thumbnails with click-to-preview overlay. */
        markdownImagePreview?: boolean;
        /** Runtime syntax highlighting options. */
        shiki?: {
            /** Additional language ids to load for code highlighting (for example ['rust', 'go']). */
            extraLangs?: string[];
        };
    };

    type VersionManifestEntry = {
        version: string;
        title?: string;
        path?: string;
    };

    type VersionManifest = {
        default?: string | null;
        versions?: VersionManifestEntry[];
        aliases?: Record<string, string>;
    };

    type VersioningUiConfig = {
        versionMenuLabel?: string;
        manifestUnavailableText?: string;
        showManifestUnavailableStatus?: boolean;
        outdatedVersionMessage?: string;
        outdatedVersionActionLabel?: string;
    };

    type VersioningLocaleUiConfig = Omit<
        VersioningUiConfig,
        "showManifestUnavailableStatus"
    >;

    type VersioningLocaleConfig = {
        ui?: VersioningLocaleUiConfig;
    };

    let {
        children,
        srcDir: configuredSrcDir = normalizeSrcDir(
            Object.prototype.hasOwnProperty.call((gregConfig as any), "docsBase")
                ? (gregConfig as any).docsBase
                : "",
        ),
        version: globalVersion = (gregConfig as any).version ?? "",
        mainTitle: globalMainTitle = (gregConfig as any).mainTitle ?? "Greg",
        useDynamicPageTitle = (gregConfig as any).useDynamicPageTitle ?? true,
        carbonAds = (gregConfig as any).carbonAds,
        outline: globalOutline =
            (gregConfig as any).outline ?? ([2, 3] as [number, number]),
        mermaidTheme = (gregConfig as any).mermaidTheme,
        mermaidThemes,
        markdownImagePreview = (gregConfig as any).markdownImagePreview ?? true,
        shiki = (gregConfig as any).shiki ?? {},
        breadcrumb = (gregConfig as any).breadcrumb ?? false,
        backToTop = (gregConfig as any).backToTop ?? false,
        contentMaxWidth = (gregConfig as any).contentMaxWidth,
        imageMaxWidth = (gregConfig as any).imageMaxWidth,
        lastModified: globalLastModified = (gregConfig as any).lastModified ?? false,
        sidebar: globalSidebar = (gregConfig as any).sidebar ?? "auto",
        nav: globalNav = (gregConfig as any).nav ?? [],
        i18nRouting = (gregConfig as any).i18nRouting ?? true,
        langMenuLabel: globalLangMenuLabel =
            (gregConfig as any).langMenuLabel ?? "Change language",
        sidebarMenuLabel: globalSidebarMenuLabel =
            (gregConfig as any).sidebarMenuLabel ?? "Menu",
        skipToContentLabel: globalSkipToContentLabel =
            (gregConfig as any).skipToContentLabel ?? "Skip to content",
        returnToTopLabel: globalReturnToTopLabel =
            (gregConfig as any).returnToTopLabel ?? "Back to top",
        darkModeSwitchLabel: globalDarkModeSwitchLabel =
            (gregConfig as any).darkModeSwitchLabel ?? "Appearance",
        lightModeSwitchTitle: globalLightModeSwitchTitle =
            (gregConfig as any).lightModeSwitchTitle ?? "Switch to light theme",
        darkModeSwitchTitle: globalDarkModeSwitchTitle =
            (gregConfig as any).darkModeSwitchTitle ?? "Switch to dark theme",
        docFooter: globalDocFooter =
            (gregConfig as any).docFooter ??
            ({ prev: "Previous", next: "Next" } as {
                prev?: string | false;
                next?: string | false;
            }),
        externalLinkIcon: globalExternalLinkIcon =
            (gregConfig as any).externalLinkIcon ?? false,
        siteTitle: globalSiteTitle = (gregConfig as any).siteTitle,
        logo: globalLogo = (gregConfig as any).logo,
        socialLinks: globalSocialLinks =
            ((gregConfig as any).socialLinks ?? []) as SocialLinkItem[],
        editLink: globalEditLink = (gregConfig as any).editLink,
        footer: globalFooter = (gregConfig as any).footer,
        aside: globalAside = (gregConfig as any).aside ?? true,
        lastUpdated: globalLastUpdated = (gregConfig as any).lastUpdated,
        searchProvider,
    }: Props = $props();

    const configLocales = ((gregConfig as any).locales ?? {}) as Record<
        string,
        LocaleConfig
    >;
    // Locale entries are precomputed here (before the router) so they can be
    // used in normalizePathForLookup to translate segment-based URLs to srcDir paths.
    const localeEntries = $derived(getLocaleEntries(configuredSrcDir, configLocales));
    const versioningConfig = ((gregConfig as any).versioning ?? null) as
        | {
              ui?: VersioningUiConfig;
              locales?: Record<string, VersioningLocaleConfig>;
              pathPrefix?: string;
                            branches?: Array<unknown>;
                            folders?: Array<unknown>;
                            foldersDir?: string;
          }
        | null;
    const globalVersioningUi = (versioningConfig?.ui ?? {}) as VersioningUiConfig;


    function getLocalizedVersioningUi(
        localesMap: Record<string, VersioningLocaleConfig> | undefined,
        localeKey: string,
    ): VersioningUiConfig {
        if (!localesMap) return {};
        const normalized = normalizeLocaleKey(localeKey);
        const noTrailing = normalized.replace(/\/$/, "");
        const trimmed = normalized.replace(/^\/+|\/+$/g, "");
        const candidates = [normalized, noTrailing, trimmed].filter(Boolean);
        for (const key of candidates) {
            const found = localesMap[key];
            if (found?.ui) return found.ui;
        }
        return {};
    }

    let versionManifest = $state<VersionManifest | null>(null);
    let manifestVersionOptions = $state<{ version: string; title: string; path: string }[]>([]);
    let versionManifestLoadError = $state(false);
    // Without the site base, like every path it is compared with.
    const versionPathPrefix = resolveVersionPrefix(
        versioningConfig?.pathPrefix,
        pathConfig.base,
    );
    const hasVersionDefinitions = $derived.by(() => {
        if (!versioningConfig) return false;
        const hasBranches =
            Array.isArray(versioningConfig.branches) &&
            versioningConfig.branches.length > 0;
        const hasFolders =
            Array.isArray(versioningConfig.folders) &&
            versioningConfig.folders.length > 0;
        const hasFoldersDir =
            typeof versioningConfig.foldersDir === "string" &&
            versioningConfig.foldersDir.trim().length > 0;
        return hasBranches || hasFolders || hasFoldersDir;
    });
    function formatOutdatedMessage(
        currentTitle: string,
        defaultTitle: string,
        template: string,
    ): string {
        if (!template) {
            return `You are viewing an older documentation version (${currentTitle}). ${defaultTitle} is currently recommended.`;
        }
        return template
            .replaceAll("{current}", currentTitle)
            .replaceAll("{default}", defaultTitle);
    }

    $effect(() => {
        let cancelled = false;

        if (!hasVersionDefinitions) {
            versionManifest = null;
            manifestVersionOptions = [];
            versionManifestLoadError = false;
            return () => {
                cancelled = true;
            };
        }

        const manifestUrl = withBase(`${versionPathPrefix}/versions.json`);

        fetch(manifestUrl)
            .then((res) => {
                if (!res.ok) {
                    throw new Error(`Unable to load ${manifestUrl}: ${res.status}`);
                }
                return res.json() as Promise<VersionManifest>;
            })
            .then((data) => {
                if (cancelled) return;
                versionManifest = data;
                versionManifestLoadError = false;
                const versions = Array.isArray(data.versions) ? data.versions : [];
                manifestVersionOptions = versions
                    .map((entry) => {
                        const version = String(entry.version || "").trim();
                        if (!version) return null;
                        const title = String(entry.title || version);
                        const rawPath = String(entry.path || `${versionPathPrefix}/${version}/`);
                        const path = normalizeSrcDir(withoutBase(rawPath));
                        return { version, title, path };
                    })
                    .filter((entry): entry is { version: string; title: string; path: string } => Boolean(entry));
            })
            .catch(() => {
                if (cancelled) return;
                versionManifest = null;
                manifestVersionOptions = [];
                versionManifestLoadError = true;
                console.warn(`[greg] Could not load ${manifestUrl}.`);
            });

        return () => {
            cancelled = true;
        };
    });

    function navigateToVersion(version: string) {
        const next = manifestVersionOptions.find((entry) => entry.version === version);
        if (!next) return;

        // The same page in the other version; the default one is served without a prefix.
        const targetPath =
            version === resolvedDefaultVersion
                ? routePath
                : normalizeSrcDir(next.path + routePath);
        const search = window.location.search || "";
        const hash = window.location.hash || "";
        window.location.assign(`${withBase(targetPath)}${search}${hash}`);
    }

    let mainEl = $state<HTMLElement | undefined>(undefined);

    // -- Modules -----------------------------------------------------------------
    // Frontmatter parsed from raw YAML by vitePluginFrontmatter (virtual module).
    // Keyed by Vite-style absolute paths, e.g. '/docs/guide/index.md'.
    // Used as the known-paths set for routing (no glob/import needed).
    type FrontmatterEntry = {
        title?: string;
        order?: number;
        layout?: "doc" | "home" | "page";
        renderer?: "runtime" | "mdsvex";
        hero?: Record<string, unknown>;
        features?: unknown[];
        outline?: OutlineOption | boolean;
        badge?: BadgeSpec;
        prev?: false | { text: string; link: string };
        next?: false | { text: string; link: string };
        _mtime?: string;
    };
    const frontmatters = allFrontmatters as Record<string, FrontmatterEntry>;

    // -- Theme -------------------------------------------------------------------
    function getSystemTheme(): "light" | "dark" {
        return window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    }

    const THEME_KEY = "greg-theme";
    const THEME_SOURCE_KEY = "greg-theme-source";

    const storedTheme = localStorage.getItem(THEME_KEY);
    const storedSource = localStorage.getItem(THEME_SOURCE_KEY);
    const initialThemeSource: "system" | "manual" =
        storedSource === "manual" ? "manual" : "system";

    let themeSource = $state<"system" | "manual">(initialThemeSource);

    let theme = $state<"light" | "dark">(
        initialThemeSource === "manual" &&
            (storedTheme === "light" || storedTheme === "dark")
            ? storedTheme
            : getSystemTheme(),
    );
    let lastSystemPrefersDark = $state(getSystemTheme() === "dark");

    function setThemeManually(next: "light" | "dark") {
        themeSource = "manual";
        theme = next;
    }

    $effect(() => {
        if (themeSource === "manual") {
            localStorage.setItem(THEME_SOURCE_KEY, "manual");
            localStorage.setItem(THEME_KEY, theme);
            return;
        }

        localStorage.removeItem(THEME_SOURCE_KEY);
        localStorage.removeItem(THEME_KEY);
    });

    $effect(() => {
        const mq = window.matchMedia("(prefers-color-scheme: dark)");

        const syncFromSystemPreference = (force: boolean) => {
            const currentPrefersDark = mq.matches;
            const changed = currentPrefersDark !== lastSystemPrefersDark;

            if (changed) {
                lastSystemPrefersDark = currentPrefersDark;
                const next = currentPrefersDark ? "dark" : "light";
                themeSource = "system";
                theme = next;
                return;
            }

            // Keep following system only when currently in system mode.
            if (force && themeSource === "system") {
                theme = currentPrefersDark ? "dark" : "light";
            }
        };

        const handleSystemPreferenceEvent = () => {
            syncFromSystemPreference(false);
        };

        syncFromSystemPreference(true);

        mq.addEventListener("change", handleSystemPreferenceEvent);
        window.addEventListener("focus", handleSystemPreferenceEvent);
        document.addEventListener(
            "visibilitychange",
            handleSystemPreferenceEvent,
        );

        return () => {
            mq.removeEventListener("change", handleSystemPreferenceEvent);
            window.removeEventListener("focus", handleSystemPreferenceEvent);
            document.removeEventListener(
                "visibilitychange",
                handleSystemPreferenceEvent,
            );
        };
    });

    $effect(() => {
        const href = withBase(theme === "dark" ? "/favicon-dark.svg?v=5" : "/favicon-light.svg?v=5");

        let el = document.querySelector(
            'link[data-greg-favicon="true"]',
        ) as HTMLLinkElement | null;

        if (!el) {
            el = document.createElement("link");
            el.rel = "icon";
            el.type = "image/svg+xml";
            el.setAttribute("data-greg-favicon", "true");
            document.head.appendChild(el);
        }

        if (el.href !== new URL(href, window.location.origin).href) {
            el.href = href;
        }
    });

    // -- Search ------------------------------------------------------------------
    const searchEnabled = $derived(
        Boolean(searchProvider) ||
            (gregConfig as any)?.search?.provider !== "none",
    );
    const aiEnabled = $derived(!!(gregConfig as any)?.search?.ai?.enabled);
    let searchOpen = $state(false);

    $effect(() => {
        if (!searchEnabled) return;
        function handleGlobalKeydown(e: KeyboardEvent) {
            if ((e.ctrlKey || e.metaKey) && e.key === "k") {
                e.preventDefault();
                searchOpen = true;
            }
        }
        window.addEventListener("keydown", handleGlobalKeydown);
        return () => window.removeEventListener("keydown", handleGlobalKeydown);
    });

    // -- Router ------------------------------------------------------------------
    const router = useRouter(frontmatters, (path) =>
        resolveLocaleForPath(
            stripVersion(
                withoutBase(path),
                versionPathPrefix,
            ),
            configuredSrcDir,
            configLocales,
            {
            mainTitle: globalMainTitle,
            nav: globalNav,
            sidebar: globalSidebar,
            outline: globalOutline,
            langMenuLabel: globalLangMenuLabel,
            sidebarMenuLabel: globalSidebarMenuLabel,
            skipToContentLabel: globalSkipToContentLabel,
            returnToTopLabel: globalReturnToTopLabel,
            darkModeSwitchLabel: globalDarkModeSwitchLabel,
            lightModeSwitchTitle: globalLightModeSwitchTitle,
            darkModeSwitchTitle: globalDarkModeSwitchTitle,
            searchButtonLabel: "Search...",
            searchModalLabel: "Search",
            searchPlaceholder: "Search docs...",
            searchLoadingText: "Loading index...",
            searchErrorText: "Failed to load search index.",
            searchSearchingText: "Searching...",
            searchNoResultsText: "No results for",
            searchStartText:
                "Start typing to search across all documentation.",
            searchResultsAriaLabel: "Search results",
            searchNavigateText: "navigate",
            searchSelectText: "open",
            searchCloseText: "close",
            aiTabLabel: "Ask AI",
            aiPlaceholder: "Ask a question about the docs\u2026",
            aiLoadingText: "Thinking\u2026",
            aiErrorText: "Something went wrong. Please try again.",
            aiStartText: "Ask me anything about this documentation. My answers are based exclusively on the docs.",
            aiSourcesLabel: "Sources",
            aiClearChatLabel: "Clear chat",
            aiSendLabel: "Send",
            docFooter: globalDocFooter,
            externalLinkIcon: globalExternalLinkIcon,
            siteTitle: globalSiteTitle,
            logo: globalLogo,
            socialLinks: globalSocialLinks,
            editLink: globalEditLink,
            footer: globalFooter,
            aside: globalAside,
            lastUpdated: globalLastUpdated,
        }).srcDir,
        (path) => {
            const spaPath = stripVersion(
                withoutBase(path),
                versionPathPrefix,
            );
            // Translate segment-based locale URLs to their srcDir-prefixed equivalent
            // for content lookup. e.g. '/pl/guide' → '/documentation/pl/guide'.
            const entry = localeEntries.find(
                (e) => e.segment && (spaPath === e.segment || spaPath.startsWith(e.segment + "/"))
            );
            if (entry) return normalizeSrcDir(entry.srcDir + spaPath.slice(entry.segment.length));
            return spaPath;
        },
    );

    const routePath = $derived(
        stripVersion(
            withoutBase(router.active),
            versionPathPrefix,
        ),
    );
    const localeContext = $derived(
        resolveLocaleForPath(routePath, configuredSrcDir, configLocales, {
            mainTitle: globalMainTitle,
            nav: globalNav,
            sidebar: globalSidebar,
            outline: globalOutline,
            langMenuLabel: globalLangMenuLabel,
            sidebarMenuLabel: globalSidebarMenuLabel,
            skipToContentLabel: globalSkipToContentLabel,
            returnToTopLabel: globalReturnToTopLabel,
            darkModeSwitchLabel: globalDarkModeSwitchLabel,
            lightModeSwitchTitle: globalLightModeSwitchTitle,
            darkModeSwitchTitle: globalDarkModeSwitchTitle,
            searchButtonLabel: "Search...",
            searchModalLabel: "Search",
            searchPlaceholder: "Search docs...",
            searchLoadingText: "Loading index...",
            searchErrorText: "Failed to load search index.",
            searchSearchingText: "Searching...",
            searchNoResultsText: "No results for",
            searchStartText:
                "Start typing to search across all documentation.",
            searchResultsAriaLabel: "Search results",
            searchNavigateText: "navigate",
            searchSelectText: "open",
            searchCloseText: "close",
            aiTabLabel: "Ask AI",
            aiPlaceholder: "Ask a question about the docs\u2026",
            aiLoadingText: "Thinking\u2026",
            aiErrorText: "Something went wrong. Please try again.",
            aiStartText: "Ask me anything about this documentation. My answers are based exclusively on the docs.",
            aiSourcesLabel: "Sources",
            aiClearChatLabel: "Clear chat",
            aiSendLabel: "Send",
            docFooter: globalDocFooter,
            externalLinkIcon: globalExternalLinkIcon,
            siteTitle: globalSiteTitle,
            logo: globalLogo,
            socialLinks: globalSocialLinks,
            editLink: globalEditLink,
            footer: globalFooter,
            aside: globalAside,
            lastUpdated: globalLastUpdated,
        }),
    );
    const currentSrcDir = $derived(localeContext.srcDir);

    /** The SPA path that renders the full-page AI chat, e.g. "/docs/ai". */
    const aiRoute = $derived(docsHref(currentSrcDir).replace(/\/$/, '') + '/ai');
    const aiPageMode = $derived(aiEnabled && router.active === aiRoute);
    // Print route (`[/<locale>]/__pdf/<book>`): renders a PDF book instead of the site
    // layout; `/__pdf` alone ('' id) lists the available books. The locale prefix
    // selects the locale's sidebar and docs root (books with `locale`).
    const pdfBookId = $derived.by(() => {
        const match = routePath.match(/(?:^|\/)__pdf(?:\/([^/]+))?\/?$/);
        if (!match) return null;
        return match[1] ? decodeURIComponent(match[1]) : "";
    });
    function applyCurrentVersionPrefix(pathname: string): string {
        const currentPath = withoutBase(window.location.pathname);
        return withVersion(
            pathname,
            versionPathPrefix,
            findActiveVersion(currentPath, versionPathPrefix),
        );
    }

    function docsHref(path: string): string {
        if (!path.startsWith("/") || EXTERNAL_RE.test(path)) return path;
        return withBase(activeDocsVersion ? applyCurrentVersionPrefix(path) : path);
    }
    setDocsHref(docsHref);

    let stopScrolling = () => {};
    /** Waits for the section if the page is still being loaded. */
    function goToAnchor(anchor: string | undefined, behavior: ScrollBehavior) {
        stopScrolling();
        if (mainEl) stopScrolling = scrollToAnchor(mainEl, anchor, behavior);
    }

    function navigateInternal(path: string) {
        void navigateInternalWithAnchor(path);
    }

    async function navigateInternalWithAnchor(path: string, anchor?: string) {
        stopScrolling();
        const previous = router.active;
        router.navigate(withBase(applyCurrentVersionPrefix(path)), anchor);
        const active = router.active;
        // The page being left may have a section of the same name.
        await tick();
        if (router.active !== active) return;
        goToAnchor(anchor, active === previous ? "smooth" : "instant");
    }

    async function goToAddressAnchor() {
        stopScrolling();
        await tick();
        goToAnchor(window.location.hash, "instant");
    }
    onMount(goToAddressAnchor);

    const SEARCH_HIGHLIGHT_STORAGE_KEY = "greg-search-highlight";

    function clearSearchHighlights(container: HTMLElement) {
        const marks = container.querySelectorAll("mark[data-greg-search-highlight='true']");
        for (const mark of marks) {
            const parent = mark.parentNode;
            if (!parent) continue;
            parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
            parent.normalize();
        }
    }

    function escapeRegex(value: string): string {
        return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function extractSearchTerms(phrase: string): string[] {
        return Array.from(
            new Set(
                phrase
                    .split(/\s+/)
                    .map((token) => token.trim())
                    .filter((token) => token.length >= 2),
            ),
        );
    }

    function highlightSearchTerms(container: HTMLElement, phrase: string): number {
        const terms = extractSearchTerms(phrase);
        if (terms.length === 0) return 0;

        const pattern = new RegExp(`(${terms.map(escapeRegex).join("|")})`, "gi");
        const loweredTerms = terms.map((term) => term.toLowerCase());
        const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
            acceptNode: (node) => {
                const parent = node.parentElement;
                if (!parent) return NodeFilter.FILTER_REJECT;
                if (
                    parent.closest(
                        "script,style,code,pre,kbd,samp,var,mark[data-greg-search-highlight='true']",
                    )
                ) {
                    return NodeFilter.FILTER_REJECT;
                }
                const text = String(node.textContent || "").toLowerCase();
                if (!text) return NodeFilter.FILTER_REJECT;
                return loweredTerms.some((term) => text.includes(term))
                    ? NodeFilter.FILTER_ACCEPT
                    : NodeFilter.FILTER_REJECT;
            },
        });

        const textNodes: Text[] = [];
        while (walker.nextNode()) {
            textNodes.push(walker.currentNode as Text);
        }

        let count = 0;
        for (const textNode of textNodes) {
            const text = textNode.textContent || "";
            pattern.lastIndex = 0;
            if (!pattern.test(text)) continue;
            pattern.lastIndex = 0;

            const fragment = document.createDocumentFragment();
            let lastIndex = 0;
            let match: RegExpExecArray | null;

            while ((match = pattern.exec(text)) !== null) {
                const index = match.index;
                if (index > lastIndex) {
                    fragment.appendChild(
                        document.createTextNode(text.slice(lastIndex, index)),
                    );
                }

                const mark = document.createElement("mark");
                mark.setAttribute("data-greg-search-highlight", "true");
                mark.textContent = match[0];
                fragment.appendChild(mark);
                count++;
                lastIndex = index + match[0].length;
            }

            if (lastIndex < text.length) {
                fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
            }

            textNode.parentNode?.replaceChild(fragment, textNode);
        }

        return count;
    }

    function applyPendingSearchHighlights() {
        if (!mainEl) return;

        let raw = "";
        try {
            raw = sessionStorage.getItem(SEARCH_HIGHLIGHT_STORAGE_KEY) || "";
        } catch {
            return;
        }
        if (!raw) return;

        let parsed: { query?: string; path?: string; timestamp?: number } | null = null;
        try {
            parsed = JSON.parse(raw);
        } catch {
            parsed = null;
        }
        if (!parsed?.query) return;

        clearSearchHighlights(mainEl);
        const matches = highlightSearchTerms(mainEl, parsed.query);

        if (matches > 0) {
            const first = mainEl.querySelector(
                "mark[data-greg-search-highlight='true']",
            ) as HTMLElement | null;
            first?.scrollIntoView({ block: "center", behavior: "smooth" });
            try {
                sessionStorage.removeItem(SEARCH_HIGHLIGHT_STORAGE_KEY);
            } catch {
                // Ignore storage errors.
            }
        }
    }

    function hasPendingSearchHighlightForRoute(): boolean {
        let raw = "";
        try {
            raw = sessionStorage.getItem(SEARCH_HIGHLIGHT_STORAGE_KEY) || "";
        } catch {
            return false;
        }
        if (!raw) return false;

        try {
            const parsed = JSON.parse(raw) as { query?: string };
            return Boolean(parsed?.query);
        } catch {
            return false;
        }
    }

    $effect(() => {
        const activePath = routePath;
        if (!activePath) return;
        if (!hasPendingSearchHighlightForRoute()) return;

        let cancelled = false;
        const timers: number[] = [];
        const start = Date.now();
        const schedule = async () => {
            await tick();
            const run = () => {
                if (cancelled) return;
                applyPendingSearchHighlights();
                if (!hasPendingSearchHighlightForRoute()) return;
                if (Date.now() - start > 6000) return;
                const id = window.setTimeout(run, 250);
                timers.push(id);
            };
            run();
        };

        schedule();
        return () => {
            cancelled = true;
            for (const id of timers) window.clearTimeout(id);
        };
    });

    $effect(() => {
        const handler = () => {
            let cancelled = false;
            const timers: number[] = [];
            const start = Date.now();
            const run = async () => {
                await tick();
                if (cancelled) return;
                applyPendingSearchHighlights();
                if (!hasPendingSearchHighlightForRoute()) return;
                if (Date.now() - start > 6000) return;
                const id = window.setTimeout(run, 250);
                timers.push(id);
            };
            run();

            return () => {
                cancelled = true;
                for (const id of timers) window.clearTimeout(id);
            };
        };

        const listener = () => {
            const cleanup = handler();
            if (cleanup) window.setTimeout(cleanup, 6500);
        };

        window.addEventListener("greg-search-highlight-request", listener);
        return () =>
            window.removeEventListener(
                "greg-search-highlight-request",
                listener,
            );
    });

    function navigateHome(path: string) {
        const currentPath = withoutBase(window.location.pathname);
        const currentVersion = findActiveVersion(currentPath, versionPathPrefix);
        if (currentVersion) {
            window.location.assign(withBase(path));
            return;
        }
        navigateInternal(path);
    }
    const localizedVersioningUi = $derived(
        getLocalizedVersioningUi(versioningConfig?.locales, localeContext.key),
    );
    const resolvedVersioningUi = $derived({
        ...globalVersioningUi,
        ...localizedVersioningUi,
    });
    const versionMenuLabel = $derived(
        String(resolvedVersioningUi.versionMenuLabel || "Version"),
    );
    const manifestUnavailableText = $derived(
        String(
            resolvedVersioningUi.manifestUnavailableText ||
                "Version selector unavailable",
        ).trim(),
    );
    const showManifestUnavailableStatus = $derived(
        globalVersioningUi.showManifestUnavailableStatus !== false,
    );
    const outdatedVersionActionLabel = $derived(
        String(resolvedVersioningUi.outdatedVersionActionLabel || "Go to latest"),
    );
    const outdatedVersionMessageTemplate = $derived(
        String(resolvedVersioningUi.outdatedVersionMessage || "").trim(),
    );
    const activeDocsVersion = $derived(
        findActiveVersion(
            withoutBase(window.location.pathname),
            versionPathPrefix,
        ),
    );
    const resolvedDefaultVersion = $derived.by(() => {
        if (!versionManifest) return null;
        const raw = String(versionManifest.default || "").trim();
        if (!raw) return null;
        const aliasTarget = versionManifest.aliases?.[raw];
        return String(aliasTarget || raw).trim() || null;
    });
    const defaultVersionEntry = $derived(
        manifestVersionOptions.find((entry) => entry.version === resolvedDefaultVersion) ?? null,
    );
    const activeVersionEntry = $derived(
        manifestVersionOptions.find((entry) => entry.version === activeDocsVersion) ?? null,
    );
    const activeMarkdownFetchPath = $derived.by(() => {
        const mdPath = router.activeMarkdownPath;
        if (!mdPath) return null;
        if (!activeDocsVersion) return withBase(mdPath);
        return withBase(`${versionPathPrefix}/${activeDocsVersion}${mdPath}`);
    });
    const showOutdatedVersionNotice = $derived(
        Boolean(
            activeDocsVersion &&
                resolvedDefaultVersion &&
                activeDocsVersion !== resolvedDefaultVersion,
        ),
    );
    const versionStatusText = $derived(
        versionManifestLoadError &&
            hasVersionDefinitions &&
            showManifestUnavailableStatus
            ? manifestUnavailableText
            : "",
    );
    const mainTitle = $derived(localeContext.mainTitle);
    const nav = $derived(localeContext.nav);
    const sidebar = $derived(localeContext.sidebar);
    const outline = $derived(localeContext.outline);
    const version = $derived(globalVersion);
    const localeFrontmatters = $derived.by(() => {
        const currentIndexKey = currentSrcDir === "/"
            ? "/index.md"
            : currentSrcDir + "/index.md";
        const currentPrefix = currentSrcDir === "/"
            ? "/"
            : currentSrcDir + "/";
        const inLocale = Object.fromEntries(
            Object.entries(frontmatters).filter(([key]) => {
                if (
                    key !== currentIndexKey &&
                    !key.startsWith(currentPrefix)
                ) {
                    return false;
                }
                // Root locale should not include localized subtrees (e.g. /docs/pl/*).
                if (currentSrcDir === normalizeSrcDir(configuredSrcDir)) {
                    const otherLocaleRoots = localeContext.allSrcDirs.filter(
                        (rp) => rp !== currentSrcDir,
                    );
                    if (
                        otherLocaleRoots.some(
                            (rp) =>
                                key === (rp === "/" ? "/index.md" : rp + "/index.md") ||
                                key.startsWith(rp === "/" ? "/" : rp + "/"),
                        )
                    ) {
                        return false;
                    }
                }
                return true;
            }),
        );
        return inLocale;
    });
    const baseMenu = $derived.by(() => {
        return Array.isArray(sidebar)
            ? (parseSidebarConfig(
                  sidebar,
                  localeFrontmatters,
                  currentSrcDir,
              ) ??
                  prepareMenu(
                      localeFrontmatters,
                      currentSrcDir,
                      localeFrontmatters,
                  ))
            : prepareMenu(
                  localeFrontmatters,
                  currentSrcDir,
                  localeFrontmatters,
              );
    });

    // -- Numbering ---------------------------------------------------------------
    // Chapter numbers come from the sidebar order (the same rule as PDF books), so
    // Markdown headings stay unnumbered. Empty links `[](/page)` become references.
    const siteNumbering = normalizeNumbering((gregConfig as any).numbering);
    const siteManifest = $derived(
        resolveBook({
            book: { id: "__site", content: "sidebar" },
            frontmatters: localeFrontmatters,
            menu: baseMenu,
            srcDir: currentSrcDir,
            target: "site",
        }),
    );
    const sitePageNumbers = $derived(
        siteNumbering
            ? computePageNumbers(siteManifest.entries, siteNumbering.depth)
            : new Map<string, number[]>(),
    );
    const siteRefTargets = $derived(buildRefTargets(siteManifest.entries, sitePageNumbers));

    function numberMenu(items: any[], numbers: Map<string, number[]>): any[] {
        return items.map((item) => {
            const number = item.link ? numbers.get(routeKey(item.link)) : undefined;
            return {
                ...item,
                label: number ? `${formatNumber(number, siteNumbering!.format)} ${item.label}` : item.label,
                children: item.children?.length ? numberMenu(item.children, numbers) : item.children,
            };
        });
    }

    const menu = $derived.by(() => {
        if (!siteNumbering?.sidebar || !sitePageNumbers.size) return baseMenu;
        const byRoute = new Map<string, number[]>();
        const prefix = currentSrcDir === "/" ? "" : currentSrcDir;
        for (const entry of siteManifest.entries) {
            if (entry.kind !== "page") continue;
            const number = sitePageNumbers.get(entry.mdKey);
            if (!number) continue;
            const key = routeKey(entry.route);
            byRoute.set(key, number);
            // Sidebar links may omit the docs prefix.
            if (prefix && key.startsWith(prefix + "/")) byRoute.set(key.slice(prefix.length), number);
        }
        return numberMenu(baseMenu, byRoute);
    });
    const flat = $derived(flattenMenu(menu));
    const localeSwitchItems = $derived(
        getLocaleSwitchItems({
            entries: localeContext.entries,
            activePath: routePath,
            activeSrcDir: currentSrcDir,
            activeLocaleKey: localeContext.key,
            frontmatters,
            preservePath: i18nRouting,
        }),
    );
    const hasRootLocale = $derived(
        localeContext.entries.some((entry) => entry.key === "/"),
    );
    const baseDocsRoot = $derived(normalizeSrcDir(configuredSrcDir));
    const defaultLocaleRoot = $derived(
        localeContext.entries[0]?.srcDir ?? baseDocsRoot,
    );

    // If every locale is namespaced (e.g. /en/, /pl/), redirect `/` and the
    // base docs root (e.g. /docs) to the first configured locale root.
    $effect(() => {
        if (hasRootLocale) return;
        if (routePath !== "/" && routePath !== baseDocsRoot) return;
        if (routePath === defaultLocaleRoot) return;
        navigateInternal(defaultLocaleRoot);
    });

    const langMenuLabel = $derived(
        localeContext.langMenuLabel ?? "Change language",
    );
    const sidebarMenuLabel = $derived(
        localeContext.sidebarMenuLabel ?? "Menu",
    );
    const skipToContentLabel = $derived(
        localeContext.skipToContentLabel ?? "Skip to content",
    );
    const returnToTopLabel = $derived(
        localeContext.returnToTopLabel ?? "Back to top",
    );
    const darkModeSwitchLabel = $derived(
        localeContext.darkModeSwitchLabel ?? "Appearance",
    );
    const lightModeSwitchTitle = $derived(
        localeContext.lightModeSwitchTitle ?? "Switch to light theme",
    );
    const darkModeSwitchTitle = $derived(
        localeContext.darkModeSwitchTitle ?? "Switch to dark theme",
    );
    const searchButtonLabel = $derived(
        localeContext.searchButtonLabel ?? "Search...",
    );
    const searchModalLabel = $derived(
        localeContext.searchModalLabel ?? "Search",
    );
    const searchPlaceholder = $derived(
        localeContext.searchPlaceholder ?? "Search docs...",
    );
    const searchLoadingText = $derived(
        localeContext.searchLoadingText ?? "Loading index...",
    );
    const searchErrorText = $derived(
        localeContext.searchErrorText ?? "Failed to load search index.",
    );
    const searchSearchingText = $derived(
        localeContext.searchSearchingText ?? "Searching...",
    );
    const searchNoResultsText = $derived(
        localeContext.searchNoResultsText ?? "No results for",
    );
    const searchStartText = $derived(
        localeContext.searchStartText ??
            "Start typing to search across all documentation.",
    );
    const searchResultsAriaLabel = $derived(
        localeContext.searchResultsAriaLabel ?? "Search results",
    );
    const searchNavigateText = $derived(
        localeContext.searchNavigateText ?? "navigate",
    );
    const searchSelectText = $derived(
        localeContext.searchSelectText ?? "open",
    );
    const searchCloseText = $derived(
        localeContext.searchCloseText ?? "close",
    );
    const aiTabLabel = $derived(
        localeContext.aiTabLabel ?? "Ask AI",
    );
    const aiPlaceholder = $derived(
        localeContext.aiPlaceholder ?? "Ask a question about the docs\u2026",
    );
    const aiLoadingText = $derived(
        localeContext.aiLoadingText ?? "Thinking\u2026",
    );
    const aiErrorText = $derived(
        localeContext.aiErrorText ?? "Something went wrong. Please try again.",
    );
    const aiStartText = $derived(
        localeContext.aiStartText ?? "Ask me anything about this documentation. My answers are based exclusively on the docs.",
    );
    const aiSourcesLabel = $derived(
        localeContext.aiSourcesLabel ?? "Sources",
    );
    const aiClearChatLabel = $derived(
        localeContext.aiClearChatLabel ?? "Clear chat",
    );
    const aiSendLabel = $derived(
        localeContext.aiSendLabel ?? "Send",
    );
    const docFooterPrevLabel = $derived(
        localeContext.docFooter?.prev ?? "Previous",
    );
    const docFooterNextLabel = $derived(
        localeContext.docFooter?.next ?? "Next",
    );
    const siteTitle = $derived(
        localeContext.siteTitle === undefined
            ? mainTitle
            : localeContext.siteTitle,
    );
    const logo = $derived(localeContext.logo);
    const socialLinks = $derived(localeContext.socialLinks ?? []);
    const editLink = $derived(localeContext.editLink);
    const footer = $derived(localeContext.footer);
    const asideMode = $derived(localeContext.aside ?? true);
    const externalLinkIcon = $derived(localeContext.externalLinkIcon ?? false);

    const lastModified = $derived.by(() => {
        const hasVisibilityToggle = Boolean(globalLastModified);
        const hasLastUpdatedConfig =
            Boolean(globalLastUpdated) ||
            Boolean(localeContext.lastUpdated) ||
            Boolean(localeContext.lastUpdatedText);

        if (!hasVisibilityToggle && !hasLastUpdatedConfig) return false;

        const base =
            (typeof globalLastModified === "object"
                ? globalLastModified
                : globalLastUpdated) ?? {};

        if (typeof globalLastModified === "object" || globalLastUpdated) {
            return {
                ...base,
                formatOptions:
                    localeContext.lastUpdated?.formatOptions ??
                    base.formatOptions,
                text:
                    localeContext.lastUpdated?.text ??
                    localeContext.lastUpdatedText ??
                    base.text,
            };
        }
        if (localeContext.lastUpdated || localeContext.lastUpdatedText) {
            return {
                text:
                    localeContext.lastUpdated?.text ??
                    localeContext.lastUpdatedText,
                formatOptions: localeContext.lastUpdated?.formatOptions,
            };
        }
        return true;
    });

    function resolveLastModifiedFormat(
        value: unknown,
    ): Intl.DateTimeFormatOptions {
        const source =
            value && typeof value === "object" && "formatOptions" in value
                ? (value as any).formatOptions
                : null;
        if (!source || typeof source !== "object") {
            return { dateStyle: "medium" };
        }
        const { forceLocale: _forceLocale, ...rest } = source as any;
        return Object.keys(rest).length ? rest : { dateStyle: "medium" };
    }

    function resolveLastModifiedLocale(value: unknown): string {
        const source =
            value && typeof value === "object" && "formatOptions" in value
                ? (value as any).formatOptions
                : null;
        const forceLocale =
            Boolean(source && typeof source === "object" && (source as any).forceLocale);
        const explicitLocale =
            value && typeof value === "object" && "locale" in value
                ? (value as any).locale
                : null;

        if (explicitLocale) return explicitLocale;
        if (forceLocale && localeContext.lang) return localeContext.lang;
        return navigator.language;
    }

    $effect(() => {
        if (!localeContext.lang) return;
        document.documentElement.lang = localeContext.lang;
    });

    $effect(() => {
        if (!localeContext.dir) return;
        document.documentElement.dir = localeContext.dir;
    });

    // Pages with `renderer: mdsvex`, collected by vitePluginFrontmatter.
    async function loadCompiledMarkdown(mdPath: string) {
        const loader = compiledPages[mdPath];
        if (!loader) return null;
        try {
            return await loader();
        } catch (err) {
            console.error("[greg] Failed to load compiled markdown module", {
                mdPath,
                err,
            });
            return null;
        }
    }

    const title = $derived(router.title(flat));
    const browserTitle = $derived.by(() => {
        if (!useDynamicPageTitle) {
            const fixedTitle = String(mainTitle ?? "").trim();
            return fixedTitle || "Greg";
        }
        const brand =
            siteTitle === false
                ? String(mainTitle || "").trim()
                : String(siteTitle ?? mainTitle ?? "").trim();
        const pageTitle = String(title ?? "").trim();
        if (!brand) return pageTitle || "Greg";
        if (!pageTitle || pageTitle === brand) return brand;
        return `${pageTitle} | ${brand}`;
    });

    $effect(() => {
        if (typeof document === "undefined") return;
        if (pdfBookId !== null) return;
        if (!browserTitle) return;
        if (document.title !== browserTitle) {
            document.title = browserTitle;
        }
    });

    // -- Content fetch -----------------------------------------------------------
    async function fetchMarkdown(mdPath: string): Promise<string> {
        const res = await fetch(mdPath);
        if (!res.ok)
            throw new Error(`${res.status} ${res.statusText} ďż˝ ${mdPath}`);
        return res.text();
    }

    /** Whether there is anything besides the frontmatter. */
    function hasBody(markdown: string): boolean {
        return !!markdown.replace(/^---\r?\n[\s\S]*?\r?\n---/, "").trim();
    }

    // -- Layout ------------------------------------------------------------------
    // Resolve the key of the active page in the frontmatter map so we can read
    // `layout` (and any other fields) without loading the full module.
    const activeKey = $derived.by(() => {
        const rel = routePath
            .replace(currentSrcDir, "")
            .replace(/^\//, "");
        const candidates: string[] = rel
            ? (
                  currentSrcDir === "/"
                      ? [
                            `/${rel}.md`,
                            `/${rel}/index.md`,
                        ]
                      : [
                            `${currentSrcDir}/${rel}.md`,
                            `${currentSrcDir}/${rel}/index.md`,
                        ]
              )
            : (currentSrcDir === "/"
                ? [`/index.md`]
                : [`${currentSrcDir}/index.md`, `${currentSrcDir}index.md`]);
        return candidates.find((c) => c in frontmatters) ?? null;
    });

    const activeFrontmatter = $derived(
        activeKey ? frontmatters[activeKey] : undefined,
    );

    /** Heading numbers and cross-reference texts for the active page. */
    const siteRenderPlugins = $derived.by(() => {
        const fileUrl = activeMarkdownFetchPath || router.activeMarkdownPath || "";
        return [
            {
                name: "rehype-numbering",
                plugin: rehypeNumbering,
                options: {
                    pageNumber: activeKey ? sitePageNumbers.get(activeKey) : undefined,
                    numbering: siteNumbering,
                    resolveRef: createRefResolver({ fileUrl, base: pathConfig.base, targets: siteRefTargets }),
                },
            },
        ];
    });

    /** Resolve a frontmatter link so bare absolute paths get the currentSrcDir prefix. */
    const resolvedHero = $derived.by(() => {
        const hero = (activeFrontmatter as any)?.hero;
        if (!hero) return undefined;
        return {
            ...hero,
            image: withBaseImage(hero.image),
            actions: hero.actions?.map((a: { link: string; [k: string]: unknown }) => ({
                ...a,
                link: (() => {
                    const link: string = a.link ?? "";
                    if (!link || !link.startsWith("/")) return link;
                    if (link === currentSrcDir || link.startsWith(currentSrcDir + "/")) return link;
                    return normalizeSrcDir(currentSrcDir + link);
                })(),
            })),
        };
    });

    const resolvedFeatures = $derived(
        (activeFrontmatter as any)?.features?.map((f: { icon?: unknown; link?: string; [k: string]: unknown }) => ({
            ...f,
            icon: withBaseImage(f.icon),
            link: (() => {
                const link = f.link ?? "";
                if (!link || !link.startsWith("/")) return f.link;
                if (link === currentSrcDir || link.startsWith(currentSrcDir + "/")) return link;
                return normalizeSrcDir(currentSrcDir + link);
            })(),
        }))
    );

    /** True when the URL is inside the current locale root path but no matching file exists. */
    const notFound = $derived(activeKey === null && routePath.startsWith(currentSrcDir));
    const notFoundUi = $derived.by(() => {
        const isPl =
            localeContext.key === "/pl/" ||
            String(localeContext.lang || "").toLowerCase().startsWith("pl");

        if (isPl) {
            return {
                title: "Strona nie znaleziona",
                description: "Nie znaleziono strony dla podanego adresu.",
                backLabel: "Wroc do dokumentacji",
            };
        }

        return {
            title: "Page not found",
            description: "We could not find a page for this address.",
            backLabel: "Back to documentation",
        };
    });
    const activeLayout = $derived<"doc" | "home" | "page">(
        activeFrontmatter?.layout ?? "doc",
    );
    const useCompiledRenderer = $derived(
        !!router.activeMarkdownPath && router.activeMarkdownPath in compiledPages,
    );

    /** Page-level outline: reads `outline` from active page frontmatter, falls back to global setting. */
    const outlineNorm = $derived(
        resolveOutline(
            activeFrontmatter?.outline,
            outline,
            localeContext.outlineLabel,
        ),
    );

    /** Auto prev/next from sidebar order; overridable per-page via frontmatter. */
    const prevNextAuto = $derived(getPrevNext(routePath, flat));
    const prevNext = $derived({
        prev:
            activeFrontmatter?.prev === false
                ? null
                : activeFrontmatter?.prev &&
                    typeof activeFrontmatter.prev === "object"
                  ? {
                        label: activeFrontmatter.prev.text,
                        link: activeFrontmatter.prev.link,
                    }
                  : prevNextAuto.prev,
        next:
            activeFrontmatter?.next === false
                ? null
                : activeFrontmatter?.next &&
                    typeof activeFrontmatter.next === "object"
                  ? {
                        label: activeFrontmatter.next.text,
                        link: activeFrontmatter.next.link,
                    }
                  : prevNextAuto.next,
    });

    /** Breadcrumb path from root to active page. */
    const breadcrumbItems = $derived(getBreadcrumbItems(routePath, menu));

    /** Whether the left nav sidebar should be visible. */
    const showSidebar = $derived(activeLayout === "doc");
    /** Whether the right outline / ads aside should be visible. */
    const showOutline = $derived(activeLayout === "doc" && asideMode !== false);

    // -- Splitter ----------------------------------------------------------------
    const sp = useSplitter();

    setPortalsContext();

    // -- Navigation drawer (small screens) ---------------------------------------
    // Below 900px the sidebar slides in over the page and also holds the top navigation.
    const DRAWER_ID = "greg-sidebar";
    const hasDrawer = $derived(
        showSidebar || nav.length > 0 || socialLinks.length > 0,
    );
    let menuOpen = $state(false);
    let menuButton = $state<HTMLButtonElement | undefined>();

    async function toggleMenu() {
        menuOpen = !menuOpen;
        if (!menuOpen) return;
        await tick();
        sp.aside?.querySelector<HTMLElement>("a, button, [tabindex='0']")?.focus();
    }

    function navigateFromMenu(path: string) {
        menuOpen = false;
        navigateInternal(path);
    }

    function closeMenuOnEscape(event: KeyboardEvent) {
        if (event.key !== "Escape" || !menuOpen || searchOpen) return;
        menuOpen = false;
        menuButton?.focus();
    }

    // A drawer left open while the window grows would keep the page inert.
    $effect(() => {
        if (!menuOpen) return;
        const wide = window.matchMedia("(min-width: 901px)");
        const close = () => (menuOpen = false);
        wide.addEventListener("change", close);
        return () => wide.removeEventListener("change", close);
    });

    // -- Internal links ----------------------------------------------------------
    const EXTERNAL_RE = /^(?:[a-z][a-z\d+\-.]*:|\/{2})/i;

    function handleInternalLinks(event: MouseEvent) {
        const anchor = (event.target as HTMLElement | null)?.closest("a");
        if (!anchor) return;

        const href = anchor.getAttribute("href");
        if (!href) return;

        const explicitTarget = anchor.getAttribute("target");
        if (explicitTarget && explicitTarget !== "_self") {
            event.preventDefault();
            const destination = anchor.href || href;
            if (explicitTarget === "_blank") {
                window.open(destination, "_blank", "noopener,noreferrer");
            } else {
                window.open(destination, explicitTarget);
            }
            return;
        }

        if (EXTERNAL_RE.test(href)) return;

        if (href.startsWith("#")) {
            event.preventDefault();
            navigateInternalWithAnchor(routePath, href.slice(1));
            return;
        }

        const hashIdx = href.indexOf("#");
        const pathPart = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
        const hashPart = hashIdx >= 0 ? href.slice(hashIdx + 1) : "";
        const pathWithoutBase = pathPart.startsWith("/")
            ? stripVersion(withoutBase(pathPart), versionPathPrefix)
            : pathPart;

        const cleanSrcDir = currentSrcDir.replace(/\/+$/, "");

        let resolvedPath: string;
        if (pathWithoutBase.startsWith("/")) {
            // In markdown docs, leading "/" is docs-root relative (srcDir),
            // matching include semantics.
            if (
                pathWithoutBase === cleanSrcDir ||
                pathWithoutBase.startsWith(cleanSrcDir + "/")
            ) {
                resolvedPath = pathWithoutBase;
            } else {
                resolvedPath = cleanSrcDir + pathWithoutBase;
            }
        } else {
            try {
                // Resolve relative links against the current markdown file directory,
                // not the route path (which may not end with "/").
                const mdPath =
                    router.activeMarkdownPath ?? `${routePath}.md`;
                const mdDir = mdPath.slice(0, mdPath.lastIndexOf("/") + 1);
                resolvedPath = new URL(pathPart, window.location.origin + mdDir)
                    .pathname;
            } catch {
                return;
            }
        }

        resolvedPath = resolvedPath.replace(/\.(md|html)$/i, "");
        resolvedPath =
            resolvedPath.replace(/\/index$/, "") || currentSrcDir;

        event.preventDefault();
        navigateInternalWithAnchor(resolvedPath, hashPart || undefined);
    }
</script>

<svelte:window
    onkeydown={closeMenuOnEscape}
    onpopstate={() => {
        menuOpen = false;
        void goToAddressAnchor();
    }}
/>

{#snippet pageStart()}
    {#if breadcrumb && activeLayout !== "home"}
        <Breadcrumb
            items={breadcrumbItems}
            navigate={navigateInternal}
            srcDir={currentSrcDir}
        />
    {/if}
{/snippet}

{#snippet pageEnd()}
    {#if lastModified && activeFrontmatter?._mtime && activeLayout !== "home"}
        {@const lmLabel =
            (typeof lastModified === "object" ? lastModified.text : null) ??
            "Last updated:"}
        {@const lmFmt = resolveLastModifiedFormat(lastModified)}
        {@const lmLocale = resolveLastModifiedLocale(lastModified)}
        <p class="doc-last-modified">
            {lmLabel}
            {new Intl.DateTimeFormat(lmLocale, lmFmt).format(
                new Date(activeFrontmatter._mtime),
            )}
        </p>
    {/if}
    {#if activeLayout === "doc"}
        {#if editLink?.pattern && router.activeMarkdownPath}
            {@const editPath = router.activeMarkdownPath
                .replace(normalizeSrcDir(configuredSrcDir), "")
                .replace(/^\//, "")}
            <p class="doc-edit-link">
                <a
                    href={editLink.pattern.replace(/:path/g, editPath)}
                    target="_blank"
                    rel="noopener noreferrer"
                    >{editLink.text ?? "Edit this page"}</a
                >
            </p>
        {/if}
        <PrevNext
            prev={prevNext.prev}
            next={prevNext.next}
            prevLabel={docFooterPrevLabel || undefined}
            nextLabel={docFooterNextLabel || undefined}
            navigate={navigateInternal}
        />
    {/if}
{/snippet}

{#snippet pageLoading()}
    <!-- The hero is already there, and most home pages have nothing below it. -->
    {#if activeLayout !== "home"}
        <div class="spinner-wrap">
            <Spinner />
        </div>
    {/if}
{/snippet}

<!-- The Markdown of the active page. -->
{#snippet pageContent()}
    {@const mdPath = router.activeMarkdownPath!}
    {@const fileUrl = activeMarkdownFetchPath || mdPath}
    {#if useCompiledRenderer}
        {#await loadCompiledMarkdown(mdPath)}
            {@render pageLoading()}
        {:then compiledModule}
            {#if compiledModule}
                {@render pageStart()}
                <CompiledPage
                    page={compiledModule.default}
                    {fileUrl}
                    docsPrefix={docsHref(currentSrcDir)}
                    imagePreview={markdownImagePreview}
                />
                {@render pageEnd()}
            {:else}
                <p class="fetch-error">Could not load page.</p>
            {/if}
        {:catch}
            <p class="fetch-error">Could not load page.</p>
        {/await}
    {:else}
        {#await fetchMarkdown(fileUrl)}
            {@render pageLoading()}
        {:then markdown}
            {#if activeLayout !== "home" || hasBody(markdown)}
                {@render pageStart()}
                <MarkdownRenderer
                    {markdown}
                    baseUrl={fileUrl}
                    docsPrefix={docsHref(currentSrcDir)}
                    {mermaidTheme}
                    {mermaidThemes}
                    enableImagePreview={markdownImagePreview}
                    shikiExtraLangs={Array.isArray(shiki?.extraLangs) ? shiki.extraLangs : []}
                    colorTheme={theme}
                    extraRehypePlugins={siteRenderPlugins}
                />
                {@render pageEnd()}
            {/if}
        {:catch}
            <p class="fetch-error">Could not load page.</p>
        {/await}
    {/if}
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_static_element_interactions -->
{#if pdfBookId === ""}
    {#await import("../pdf/PdfIndex.svelte") then { default: PdfIndex }}
        <PdfIndex srcDir={currentSrcDir} menu={baseMenu} {frontmatters} />
    {/await}
{:else if pdfBookId !== null}
    {#await import("../pdf/PrintBook.svelte") then { default: PrintBook }}
        <PrintBook
            bookId={pdfBookId}
            srcDir={currentSrcDir}
            menu={baseMenu}
            {frontmatters}
            {mermaidTheme}
            {mermaidThemes}
            shikiExtraLangs={Array.isArray(shiki?.extraLangs) ? shiki.extraLangs : []}
        />
    {/await}
{:else if aiPageMode && aiEnabled}
    <div class="greg greg-ai-page" data-theme={theme}>
        <header class="ai-page-header">
            <button class="ai-page-close" type="button" onclick={() => history.back()} title="Close">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" width="16" height="16">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
            <span class="ai-page-title">{aiTabLabel}</span>
        </header>
        <div class="ai-page-body">
            <AiChat
                onNavigate={(path, anchor) => { navigateInternalWithAnchor(path, anchor); }}
                onClose={() => history.back()}
                localeSrcDir={currentSrcDir}
                placeholder={aiPlaceholder}
                loadingText={aiLoadingText}
                errorText={aiErrorText}
                startText={aiStartText}
                sourcesLabel={aiSourcesLabel}
                clearChatLabel={aiClearChatLabel}
                sendLabel={aiSendLabel}
            />
        </div>
    </div>
{:else}
<div
    class="greg"
    data-theme={theme}
    data-external-link-icon={externalLinkIcon ? "true" : "false"}
    style:--greg-content-max-width={contentMaxWidth}
    style:--greg-image-max-width={imageMaxWidth}
    onmousemove={sp.onMouseMove}
    onmouseup={sp.onMouseUp}
    onclick={handleCodeGroupClick}
    onkeydown={handleCodeGroupKeydown}
>
    <a class="skip-link" href="#greg-main-content">{skipToContentLabel}</a>
    <DocsSiteHeader
        srcDir={currentSrcDir}
        {siteTitle}
        {logo}
        {socialLinks}
        {mainTitle}
        {version}
        {nav}
        locales={localeSwitchItems}
        {langMenuLabel}
        {theme}
        {darkModeSwitchLabel}
        {lightModeSwitchTitle}
        {darkModeSwitchTitle}
        {searchButtonLabel}
        showSearch={searchEnabled}
        showAiButton={aiEnabled && !aiPageMode}
        onOpenAiPage={() => router.navigate(aiRoute)}
        versionOptions={manifestVersionOptions}
        activeVersion={activeDocsVersion ?? resolvedDefaultVersion}
        {versionMenuLabel}
        {versionStatusText}
        onVersionChange={navigateToVersion}
        onThemeChange={(t) => setThemeManually(t)}
        navigate={navigateInternal}
        {navigateHome}
        onOpenSearch={() => (searchOpen = true)}
        showMenuButton={hasDrawer}
        {menuOpen}
        menuLabel={sidebarMenuLabel}
        menuId={DRAWER_ID}
        bind:menuButton
        onToggleMenu={toggleMenu}
    />

    {#if showOutdatedVersionNotice && defaultVersionEntry && activeVersionEntry}
        <VersionOutdatedNotice
            currentTitle={activeVersionEntry.title}
            defaultTitle={defaultVersionEntry.title}
            message={formatOutdatedMessage(
                activeVersionEntry.title,
                defaultVersionEntry.title,
                outdatedVersionMessageTemplate,
            )}
            actionLabel={outdatedVersionActionLabel}
            onGoToDefault={() => navigateToVersion(defaultVersionEntry.version)}
        />
    {/if}

    <div class="greg-body" class:aside-left={asideMode === "left"}>
        {#if hasDrawer}
            <aside
                id={DRAWER_ID}
                class="greg-sidebar"
                class:drawer-only={!showSidebar}
                class:open={menuOpen}
                bind:this={sp.aside}
            >
                {#if nav.length || socialLinks.length}
                    <DrawerNav {nav} {socialLinks} navigate={navigateFromMenu} />
                {/if}
                {#if showSidebar}
                    <DocsNavigation
                        {menu}
                        srcDir={currentSrcDir}
                        ariaLabel={sidebarMenuLabel}
                        active={routePath}
                        navigate={navigateFromMenu}
                    />
                {/if}
            </aside>
            {#if menuOpen}
                <button
                    class="drawer-backdrop"
                    type="button"
                    tabindex="-1"
                    aria-hidden="true"
                    onclick={() => (menuOpen = false)}
                ></button>
            {/if}
        {/if}
        {#if showSidebar}
            <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_static_element_interactions -->
            <div
                class="splitter"
                bind:this={sp.splitter}
                onmousedown={sp.onMouseDown}
            >
                <span class="splitter-handle" aria-hidden="true">
                    <EllipsisVertical size={18} />
                </span>
            </div>
        {/if}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <main
            id="greg-main-content"
            bind:this={mainEl}
            class:layout-home={activeLayout === "home"}
            class:layout-page={activeLayout === "page"}
            onclick={handleInternalLinks}
            tabindex="-1"
            inert={menuOpen}
        >
            {#if activeLayout === "home"}
                <LayoutHome
                    hero={resolvedHero}
                    features={resolvedFeatures}
                >
                    {#if router.activeMarkdownPath}
                        <div class="home-content">{@render pageContent()}</div>
                    {/if}
                </LayoutHome>
            {:else if router.activeMarkdownPath}
                {@render pageContent()}
            {:else if notFound}
                <div class="not-found">
                    <p class="not-found-code">404</p>
                    <h1>{notFoundUi.title}</h1>
                    <p>{notFoundUi.description}</p>
                    <p class="not-found-path"><code>{router.active}</code></p>
                    <!-- svelte-ignore a11y_invalid_attribute -->
                    <a
                        href={docsHref(currentSrcDir)}
                        onclick={(e) => {
                            e.preventDefault();
                            navigateInternal(currentSrcDir);
                        }}>{notFoundUi.backLabel}</a
                    >
                </div>
            {:else if title}
                <h1>{title}</h1>
                {@render children?.()}
            {/if}
        </main>
        <aside
            class="greg-aside-outline"
            class:hidden={(!outlineNorm && !carbonAds) || !showOutline || asideMode === false}
        >
            {#if outlineNorm && showOutline}
                <Outline
                    container={mainEl}
                    level={outlineNorm.level}
                    label={outlineNorm.label}
                    active={routePath}
                />
            {/if}
            {#if carbonAds && showOutline}
                <CarbonAds
                    code={carbonAds.code}
                    placement={carbonAds.placement}
                    active={routePath}
                />
            {/if}
        </aside>
    </div>
    {#if
        !showSidebar &&
        (footer?.message || footer?.copyright)
    }
        <footer class="doc-footer">
            {#if footer?.message}<p>{footer.message}</p>{/if}
            {#if footer?.copyright}<p>{footer.copyright}</p>{/if}
        </footer>
    {/if}
    {#if searchEnabled}
        <SearchModal
            bind:open={searchOpen}
            onClose={() => (searchOpen = false)}
            onNavigate={navigateInternalWithAnchor}
            localeSrcDir={currentSrcDir}
            indexUrl={withBase(applyCurrentVersionPrefix("/search-index.json"))}
            allLocaleSrcDirs={localeContext.allSrcDirs}
            baseSrcDir={normalizeSrcDir(configuredSrcDir)}
            {searchModalLabel}
            {searchPlaceholder}
            {searchLoadingText}
            {searchErrorText}
            {searchSearchingText}
            {searchNoResultsText}
            {searchStartText}
            {searchResultsAriaLabel}
            {searchNavigateText}
            {searchSelectText}
            {searchCloseText}
            {aiTabLabel}
            {aiPlaceholder}
            {aiLoadingText}
            {aiErrorText}
            {aiStartText}
            {aiSourcesLabel}
            {aiClearChatLabel}
            {aiSendLabel}
            {searchProvider}
        />
    {/if}
    {#if backToTop}
        <BackToTop target={mainEl} label={returnToTopLabel} />
    {/if}
</div>
{/if}

<style lang="scss">
    /* ── Full-page AI chat ──────────────────────────────────── */
    .greg-ai-page {
        display: flex;
        flex-direction: column;
        height: 100dvh;
        overflow: hidden;
        background: var(--greg-menu-background);
    }

    .ai-page-header {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0 1rem;
        height: var(--greg-header-height, 56px);
        border-bottom: 1px solid var(--greg-border-color);
        background: var(--greg-header-background);
        flex-shrink: 0;
    }

    .ai-page-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0.3rem;
        border: none;
        background: none;
        color: var(--greg-menu-section-color);
        cursor: pointer;
        border-radius: 4px;
        transition: color 0.15s, background 0.15s;
        &:hover { color: var(--greg-color); background: var(--greg-menu-hover-background); }
    }

    .ai-page-title {
        font-size: 0.9rem;
        font-weight: 600;
        color: var(--greg-color);
    }

    .ai-page-body {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        max-width: 860px;
        width: 100%;
        margin: 0 auto;
        padding: 0 1rem;
    }

    .skip-link {
        position: absolute;
        left: 0.75rem;
        top: 0.5rem;
        z-index: 1000;
        padding: 0.4rem 0.6rem;
        border-radius: 0.4rem;
        border: 1px solid var(--greg-border-color);
        background: var(--greg-header-background);
        color: var(--greg-color);
        text-decoration: none;
        transform: translateY(-150%);
        transition: transform 0.15s ease;
    }

    .skip-link:focus-visible {
        transform: translateY(0);
        outline: 2px solid var(--greg-accent);
        outline-offset: 2px;
    }

    .greg {
        display: flex;
        flex-flow: column nowrap;
        background-color: var(--greg-background);
        color: var(--greg-color);
        height: 100vh;
        overflow: hidden;
    }

    /* -- Body layout ---------------------------------------------------------- */
    .greg-body {
        display: flex;
        flex-flow: row nowrap;
        flex: 1;
        overflow: hidden;
        width: 100%;

        &.aside-left {
            .greg-aside-outline {
                order: 1;
                border-left: none;
                border-right: 1px solid var(--greg-border-color);
            }

            main {
                order: 2;
            }
        }
    }

    .splitter {
        background-color: transparent;
        border-left: 1px solid var(--greg-border-color);
        width: 7px;
        height: 100%;
        cursor: col-resize;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        user-select: none;
        transition: background-color 0.15s;

        .splitter-handle {
            width: 7px;
            height: 32px;
            color: var(--greg-splitter-handler-color);
            background-color: var(--greg-splitter-handler-background);
            border-radius: 0 7px 7px 0;
            transition: color 0.15s;
            pointer-events: none;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;

            :global(svg) {
                display: block;
                margin: 0 auto;
                flex-shrink: 0;
                padding: 0;
            }

        }

        &:hover {
            border-color: var(--greg-splitter-active-border);

            .splitter-handle {
                background-color: var(--greg-splitter-active-handler-background);
                color: var(--greg-splitter-active-handler-color);
            }
        }
    }

    aside {
        width: 16rem;
        background-color: var(--greg-menu-background);
        padding: 1rem 0.75rem;
        display: flex;
        flex-flow: column nowrap;
        gap: 0.4rem;
        flex-shrink: 0;
        overflow-y: auto;

        &.greg-aside-outline {
            width: 280px;
            border-right: none;
            border-left: 1px solid var(--greg-border-color);
            padding: 1rem;
            overflow-y: auto;
        }

        &.hidden {
            display: none;
        }
    }

    main {
        background-color: var(--greg-main-background);
        padding: 2rem 3rem;
        width: 100%;
        display: flex;
        flex-flow: column nowrap;
        gap: 0.5em;
        justify-content: flex-start;
        overflow-y: auto;

        h1 {
            font-size: 1.8rem;
            font-weight: 700;
            border-bottom: 1px solid var(--greg-border-color);
            padding-bottom: 0.5rem;
            margin-bottom: 0.5rem;
            color: var(--greg-color);
        }
    }

    /* The home page has its own limit. */
    main:not(.layout-home) > :global(*) {
        box-sizing: border-box;
        width: 100%;
        max-width: var(--greg-content-max-width, none);
        margin-inline: auto;
    }

    /* As wide as the features above it. */
    .home-content > :global(.markdown-renderer) {
        max-width: calc(1152px + 2 * var(--home-gutter, 24px));
        margin: 3rem auto;
        padding-inline: var(--home-gutter, 24px);
    }

    @media (min-width: 640px) {
        .home-content {
            --home-gutter: 48px;
        }
    }

    @media (min-width: 960px) {
        .home-content {
            --home-gutter: 64px;
        }
    }

    .drawer-only,
    .drawer-backdrop {
        display: none;
    }

    @media (max-width: 1100px) {
        aside.greg-aside-outline {
            display: none;
        }
    }

    @media (max-width: 900px) {
        .greg {
            height: 100dvh;
        }

        .splitter {
            display: none;
        }

        aside.greg-sidebar {
            display: flex;
            position: fixed;
            z-index: 20;
            top: var(--greg-header-height);
            bottom: 0;
            left: 0;
            /* Over the width set by dragging the splitter on a larger screen. */
            width: min(20rem, 85vw) !important;
            visibility: hidden;
            transform: translateX(-100%);
            transition: transform 0.2s, visibility 0.2s;

            &.open {
                visibility: visible;
                transform: none;
                /* Visible at once, so that it can take the focus. */
                transition: transform 0.2s;
            }
        }

        .drawer-backdrop {
            display: block;
            position: fixed;
            z-index: 19;
            inset: var(--greg-header-height) 0 0;
            padding: 0;
            border: none;
            background: rgb(0 0 0 / 0.45);
        }

        main {
            min-width: 0;
            padding: 1.25rem 1rem 4rem;

            &.layout-home {
                padding-inline: 0;
            }
        }
    }

    @media (prefers-reduced-motion: reduce) {
        aside.greg-sidebar,
        aside.greg-sidebar.open {
            transition: none;
        }
    }

    .spinner-wrap {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;

        :global(.loader::before),
        :global(.loader::after) {
            box-shadow: 0 0 0 3px var(--greg-accent) inset;
            filter: drop-shadow(40px 40px 0 var(--greg-accent));
        }
        :global(.loader::after) {
            filter: drop-shadow(-40px 40px 0 var(--greg-accent));
        }
    }

    .doc-last-modified {
        font-size: 0.8rem;
        color: var(--greg-menu-section-color);
        margin-top: 1.5rem;
    }

    .doc-edit-link {
        font-size: 0.85rem;
        margin: 0.25rem 0 0;

        a {
            color: var(--greg-accent);
            text-decoration: none;

            &:hover {
                text-decoration: underline;
            }
        }
    }

    .doc-footer {
        border-top: 1px solid var(--greg-border-color);
        padding: 1rem 2rem;
        color: var(--greg-menu-section-color);
        font-size: 0.85rem;

        p {
            margin: 0.2rem 0;
        }
    }

    .not-found {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        text-align: center;
        padding: 4rem 2rem;

        .not-found-code {
            font-size: 6rem;
            font-weight: 700;
            line-height: 1;
            color: var(--greg-accent);
            margin: 0;
        }

        h1 {
            font-size: 1.5rem;
            margin: 0 0 0.5rem;
        }

        .not-found-path {
            color: var(--greg-menu-section-color);
            font-size: 0.9rem;
            margin: 0 0 1.5rem;
        }

        a {
            color: var(--greg-accent);
            font-weight: 500;
            text-decoration: none;
            &:hover {
                text-decoration: underline;
            }
        }
    }
</style>
