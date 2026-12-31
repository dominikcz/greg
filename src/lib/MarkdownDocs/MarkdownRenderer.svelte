<script module lang="ts">
    /**
     * MarkdownRenderer
     *
     * Renders a raw Markdown string to HTML in the browser using the same
     * remark/rehype pipeline as the build-time mdsvex setup (minus Svelte-specific
     * and filesystem-specific plugins).
     *
     * Syntax highlighting is provided by Shiki (same engine as build-time mdsvex).
    * Svelte components (Badge, Button, Image, Link, CodeGroup) are hydrated after render.
     * Mermaid diagrams are rendered via mermaid.js after render.
     */
    import { unified } from "unified";
    import { visit } from "unist-util-visit";
    import { mount, unmount, untrack } from "svelte";

    import {
        COMPONENT_REGISTRY,
        getRuntimeRenderHandlers,
        getThemeChangeRenderHandlers,
        runRenderHandlers,
        getRemarkPluginEntries,
        getRehypePluginEntries,
        applyPluginEntries,
        type PluginEntry,
        type RenderHandler,
    } from "./markdownRendererRuntime";
    import { isolateContainers } from "./remarkContainers.js";
    import {
        parseCodeDirectives,
        decorateHighlightedCodeHtml,
    } from "./codeDirectives.js";

    import {
        MERMAID_THEMES,
        DEFAULT_MERMAID_THEME,
        getColorSchemeTheme,
    } from "./mermaidThemes.js";
    import {
        createBundledHighlighter,
        type HighlighterGeneric,
    } from "shiki/core";
    import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

    const shikiThemes = {
        light: "github-light",
        dark: "github-dark",
    } as const;
    const shikiDefaultLang = "text";
    const shikiLangAliases: Record<string, string> = {
        js: "javascript",
        ts: "typescript",
        sh: "bash",
        shell: "bash",
        zsh: "bash",
        yml: "yaml",
        md: "markdown",
        txt: "text",
        py: "python",
        cs: "csharp",
        "c#": "csharp",
        delphi: "pascal",
    };
    const shikiBundledLangs = {
        javascript: () => import("@shikijs/langs/javascript"),
        typescript: () => import("@shikijs/langs/typescript"),
        bash: () => import("@shikijs/langs/bash"),
        json: () => import("@shikijs/langs/json"),
        html: () => import("@shikijs/langs/html"),
        css: () => import("@shikijs/langs/css"),
        yaml: () => import("@shikijs/langs/yaml"),
        markdown: () => import("@shikijs/langs/markdown"),
        svelte: () => import("@shikijs/langs/svelte"),
        csharp: () => import("@shikijs/langs/csharp"),
        sql: () => import("@shikijs/langs/sql"),
        ini: () => import("@shikijs/langs/ini"),
        python: () => import("@shikijs/langs/python"),
        pascal: () => import("@shikijs/langs/pascal"),
    };
    type ShikiBundledLang = keyof typeof shikiBundledLangs;

    const shikiBaseLangs: ShikiBundledLang[] = [
        "javascript",
        "typescript",
        "bash",
        "json",
        "html",
        "css",
        "yaml",
        "markdown",
        "svelte",
        "csharp",
        "sql",
        "ini",
        "python",
        "pascal",
    ];

    const shikiBundledThemes = {
        "github-light": () => import("@shikijs/themes/github-light"),
        "github-dark": () => import("@shikijs/themes/github-dark"),
    };

    const createShikiHighlighter = createBundledHighlighter({
        langs: shikiBundledLangs,
        themes: shikiBundledThemes,
        engine: createJavaScriptRegexEngine,
    });

    const shikiHighlighterPromises = new Map<
        string,
        Promise<HighlighterGeneric<any, any>>
    >();

    function asBundledShikiLang(value: string): ShikiBundledLang | null {
        if (Object.prototype.hasOwnProperty.call(shikiBundledLangs, value)) {
            return value as ShikiBundledLang;
        }
        return null;
    }

    function normalizeShikiLang(value: string): string {
        const raw = String(value || "")
            .trim()
            .toLowerCase();
        return shikiLangAliases[raw] ?? raw;
    }

    function resolveConfiguredShikiLangs(extraLangs: string[] = []) {
        const resolved = new Set<ShikiBundledLang>(shikiBaseLangs);
        for (const candidate of extraLangs) {
            const normalized = normalizeShikiLang(candidate);
            const bundled = asBundledShikiLang(normalized);
            if (bundled) resolved.add(bundled);
        }
        return Array.from(resolved);
    }

    function getShikiHighlighter(langs: ShikiBundledLang[]) {
        const cacheKey = langs.slice().sort().join("|");
        const cached = shikiHighlighterPromises.get(cacheKey);
        if (cached) return cached;

        const promise = createShikiHighlighter({
            themes: [shikiThemes.light, shikiThemes.dark],
            langs,
        });
        shikiHighlighterPromises.set(cacheKey, promise);
        return promise;
    }

    function parseClassNameList(value: unknown): string[] {
        if (Array.isArray(value)) return value.map(String).filter(Boolean);
        if (typeof value === "string")
            return value.split(/\s+/).filter(Boolean);
        return [];
    }

    function mergeClassNames(...lists: Array<string[]>) {
        return [...new Set(lists.flat().filter(Boolean))];
    }

    function extractAttr(html: string, tag: string, attr: string) {
        const match = html.match(
            new RegExp(`<${tag}\\b[^>]*\\b${attr}="([^"]*)"`, "i"),
        );
        return match?.[1] ?? "";
    }

    function extractCodeInnerHtml(shikiHtml: string) {
        const match = shikiHtml.match(
            /<pre\b[^>]*>\s*<code\b[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/i,
        );
        return match?.[1] ?? "";
    }

    function resolveShikiLang(
        highlighter: HighlighterGeneric<any, any>,
        language: string,
    ) {
        const rawLang = normalizeShikiLang(language);
        const mapped = rawLang;
        const loaded = highlighter.getLoadedLanguages();
        if (loaded.includes(mapped)) return mapped;
        if (loaded.includes(rawLang)) return rawLang;
        return shikiDefaultLang;
    }

</script>

<script lang="ts">
    let runtimeRenderHandlers: RenderHandler[] = [];
    let themeChangeRenderHandlers: RenderHandler[] = [];

    let mountedInstances: ReturnType<typeof mount>[] = [];

    function hydrateComponents(root: HTMLElement) {
        for (const c of mountedInstances) unmount(c);
        mountedInstances = [];

        for (const [tagName, entry] of Object.entries(COMPONENT_REGISTRY)) {
            const selector = entry.selector ?? tagName;
            for (const el of Array.from(
                root.querySelectorAll(selector),
            ) as HTMLElement[]) {
                const props = entry.buildProps(el);

                const wrapper = document.createElement("span");
                el.replaceWith(wrapper);
                mountedInstances.push(
                    mount(entry.component, { target: wrapper, props }),
                );
            }
        }
    }

    // Greg follows Mermaid's defaults (ELK layout, "neo" look); the built-in themes
    // style both the neo and the classic look, so diagrams can still opt into classic.
    const MERMAID_DEFAULTS = { startOnLoad: false };

    async function initMermaid(
        root: HTMLElement,
        themeConfig: Record<string, unknown> = {},
    ) {
        const blocks = Array.from(
            root.querySelectorAll("pre.mermaid"),
        ) as HTMLElement[];
        if (!blocks.length) return;
        // Save the original source text so we can restore it for re-renders.
        for (const b of blocks) {
            if (!b.dataset.mermaidSrc)
                b.dataset.mermaidSrc = b.textContent ?? "";
        }
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({ ...MERMAID_DEFAULTS, ...themeConfig });
        await mermaid.run({ nodes: blocks });
    }

    /**
     * Re-renders mermaid diagrams in `root` with a new theme config.
     * Restores original source text from `data-mermaid-src` before calling
     * mermaid.run(), because mermaid replaces the element's innerHTML with SVG.
     */
    async function rerenderMermaid(
        root: HTMLElement,
        themeConfig: Record<string, unknown> = {},
    ) {
        const blocks = Array.from(
            root.querySelectorAll("pre.mermaid[data-mermaid-src]"),
        ) as HTMLElement[];
        if (!blocks.length) return;
        for (const b of blocks) {
            b.removeAttribute("data-processed");
            b.textContent = b.dataset.mermaidSrc ?? "";
        }
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({ ...MERMAID_DEFAULTS, ...themeConfig });
        await mermaid.run({ nodes: blocks });
    }

    // ── Props ────────────────────────────────────────────────────────────────────

    type Props = {
        markdown: string;
        /** URL path of the current .md file, e.g. '/docs/guide/getting-started.md'. Used to resolve relative imports. */
        baseUrl?: string;
        /** Docs URL prefix, e.g. '/docs'. */
        docsPrefix?: string;
        /**
         * Key of the active Mermaid theme. Must be present in `mermaidThemes`.
         * Defaults to `'material'`.
         */
        mermaidTheme?: string;
        /**
         * Additional (or override) Mermaid theme configs keyed by theme name.
         * Merged on top of the built-in `MERMAID_THEMES` object.
         */
        mermaidThemes?: Record<string, Record<string, unknown>>;
        /**
         * Current colour scheme of the host application.
         * When `'dark'`, automatically selects `mermaidTheme + '-dark'` if available.
         */
        colorTheme?: "light" | "dark";
        /** Enable markdown image thumbnails + click-to-preview overlay. */
        enableImagePreview?: boolean;
        /** Additional Shiki language ids loaded for runtime highlighting. */
        shikiExtraLangs?: string[];
        /** Output target; 'pdf' renders `pdf-only` content and drops `web-only`. */
        target?: "web" | "pdf";
        /** Active PDF book id (filters `::: pdf-only <book>`). */
        bookId?: string;
        /** Extra rehype plugins, applied after the built-in ones (before stringify). */
        extraRehypePlugins?: PluginEntry[];
        /** Called after the HTML is in the DOM and render handlers (components, Mermaid) finished. */
        onrendered?: (root: HTMLElement) => void;
    };
    let {
        markdown,
        baseUrl = "/docs/index.md",
        docsPrefix = "/docs",
        mermaidTheme = DEFAULT_MERMAID_THEME,
        mermaidThemes: extraThemes = {},
        colorTheme,
        enableImagePreview = true,
        shikiExtraLangs = [],
        target = "web",
        bookId,
        extraRehypePlugins = [],
        onrendered,
    }: Props = $props();

    const configuredShikiLangs = $derived.by(() =>
        resolveConfiguredShikiLangs(shikiExtraLangs),
    );

    /** Combined theme map: built-ins overridden/extended by user-supplied themes. */
    const allMermaidThemes = $derived({ ...MERMAID_THEMES, ...extraThemes });

    /**
     * Effective theme key: switches to `<base>-dark` variant when colorTheme is dark
     * and such a variant exists in allMermaidThemes.
     */
    const effectiveMermaidTheme = $derived(
        getColorSchemeTheme(mermaidTheme, colorTheme, allMermaidThemes),
    );

    /** Resolved MermaidConfig for the currently active theme. */
    const activeMermaidThemeConfig = $derived(
        (allMermaidThemes[effectiveMermaidTheme] ??
            allMermaidThemes[DEFAULT_MERMAID_THEME] ??
            {}) as Record<string, unknown>,
    );

    // ── Rehype plugin: mermaid code blocks ───────────────────────────────────────
    // Transforms <pre><code class="language-mermaid"> into <pre class="mermaid">
    // so that mermaid.run() can pick it up after render.

    function rehypeMermaid() {
        return (tree: any) => {
            visit(tree, "element", (node: any, index: any, parent: any) => {
                if (node.tagName !== "pre" || !parent || index == null) return;
                const code = node.children?.[0];
                if (!code || code.tagName !== "code") return;
                const cls: string[] = code.properties?.className ?? [];
                if (!cls.includes("language-mermaid")) return;
                const text = (code.children ?? [])
                    .filter((c: any) => c.type === "text")
                    .map((c: any) => c.value)
                    .join("");
                parent.children[index] = {
                    type: "element",
                    tagName: "pre",
                    properties: { className: ["mermaid"] },
                    children: [{ type: "text", value: text }],
                };
            });
        };
    }

    // ── Rehype plugin: normalize <Steps> wrapper in runtime HTML ───────────────
    // In browser rendering, unknown component tags are serialized as lowercase
    // HTML tags (e.g. <Steps> -> <steps>). Convert them to a regular block wrapper
    // with a stable class so CSS can style them exactly like Starlight steps.
    function rehypeStepsWrapper() {
        return (tree: any) => {
            visit(tree, "element", (node: any) => {
                if (node.tagName !== "steps") return;
                node.tagName = "div";
                const existing = Array.isArray(node.properties?.className)
                    ? node.properties.className
                    : [];
                node.properties = {
                    ...(node.properties ?? {}),
                    className: existing.includes("greg-steps")
                        ? existing
                        : [...existing, "greg-steps"],
                };
            });

            // With allowDangerousHtml and without rehype-raw, custom HTML tags may
            // remain as `raw` nodes. Normalize those too so styling still applies.
            visit(tree, "raw", (node: any) => {
                if (typeof node.value !== "string") return;
                node.value = node.value
                    .replace(/<\s*steps\b[^>]*>/gi, '<div class="greg-steps">')
                    .replace(/<\s*\/\s*steps\s*>/gi, "</div>");
            });
        };
    }

    // ── Rehype plugin: markdown image component hydration ──────────────────────
    // Replaces plain markdown <img> with <markdownimage> so runtime hydration can
    // mount a Svelte component (thumbnail + modal + caption logic).
    function rehypeMarkdownImageThumbs() {
        return (tree: any) => {
            if (!enableImagePreview) return;
            visit(tree, "element", (node: any) => {
                if (node.tagName !== "img") return;
                node.tagName = "markdownimage";
            });
        };
    }

    // ── Rehype plugin: shiki code blocks ─────────────────────────────────────────

    function rehypeShiki() {
        return async (tree: any) => {
            const highlighter = await getShikiHighlighter(configuredShikiLangs);

            visit(tree, "element", (node: any, _index: any, parent: any) => {
                if (node.tagName !== "code") return;
                // Only highlight fenced code blocks (parent is <pre>)
                if (parent?.tagName !== "pre") return;

                const raw =
                    node.children
                        ?.filter((c: any) => c.type === "text")
                        .map((c: any) => c.value)
                        .join("") ?? "";
                const meta = String(node.properties?.["data-code-meta"] ?? "");

                // Read language from class="language-xxx"
                const cls: string =
                    (node.properties?.className ?? []).find((c: string) =>
                        c.startsWith("language-"),
                    ) ?? "";
                const lang = cls.replace("language-", "");
                const directives = parseCodeDirectives(raw, meta, lang);

                // Attach data-code-lang for rehypeCodeTitle / code group
                if (lang) node.properties["data-code-lang"] = lang;

                try {
                    const safeLang = resolveShikiLang(highlighter, lang);
                    const shikiHtml = highlighter.codeToHtml(
                        directives.cleanedCode,
                        {
                            lang: safeLang,
                            themes: shikiThemes,
                            defaultColor: false,
                        },
                    );

                    const preClasses = parseClassNameList(
                        extractAttr(shikiHtml, "pre", "class"),
                    );
                    const preStyle = extractAttr(shikiHtml, "pre", "style");
                    const preDir = extractAttr(shikiHtml, "pre", "dir");
                    const preTabIndex = extractAttr(
                        shikiHtml,
                        "pre",
                        "tabindex",
                    );
                    const codeClasses = parseClassNameList(
                        extractAttr(shikiHtml, "code", "class"),
                    );

                    let highlighted = extractCodeInnerHtml(shikiHtml);
                    highlighted = decorateHighlightedCodeHtml(
                        highlighted,
                        directives,
                    );

                    const hasFocusedLines = directives.lineInfo.some(
                        (info: any) => Boolean(info?.focus),
                    );
                    const hasDiff = directives.lineInfo.some((info: any) =>
                        Boolean(
                            info?.diffAdd ||
                                info?.diffRemove ||
                                info?.diffWarning ||
                                info?.diffError,
                        ),
                    );

                    parent.properties = {
                        ...(parent.properties ?? {}),
                        ...(preStyle ? { style: preStyle } : {}),
                        ...(preDir ? { dir: preDir } : {}),
                        ...(preTabIndex
                            ? { tabIndex: Number(preTabIndex) }
                            : {}),
                        className: mergeClassNames(
                            parseClassNameList(parent.properties?.className),
                            preClasses,
                            hasFocusedLines ? ["has-focused-lines"] : [],
                            hasDiff ? ["has-diff"] : [],
                        ),
                    };

                    node.properties = {
                        ...(node.properties ?? {}),
                        className: mergeClassNames(
                            parseClassNameList(node.properties?.className),
                            codeClasses,
                        ),
                    };

                    if (directives.lineNumbers?.enabled) {
                        const totalLines = directives.lineInfo.length;
                        const start = Number.isFinite(
                            directives.lineNumbers.start,
                        )
                            ? directives.lineNumbers.start
                            : 1;
                        const maxDigits = String(
                            Math.max(start + totalLines - 1, start),
                        ).length;
                        node.properties["data-line-numbers"] = "true";
                        node.properties["data-line-numbers-max-digits"] =
                            String(maxDigits);
                    }

                    node.children = [{ type: "raw", value: highlighted }];
                } catch {
                    return; // leave as-is on failure
                }
            });
        };
    }

    // ── Processor ────────────────────────────────────────────────────────────────
    // Rebuilt whenever baseUrl changes (each page navigation) so remarkImportsBrowser
    // gets the correct relative-path context.

    function buildProcessor(currentBaseUrl: string, currentDocsPrefix: string) {
        const processor = unified();
        applyPluginEntries(
            processor,
            getRemarkPluginEntries(currentBaseUrl, currentDocsPrefix, {
                target,
                bookId,
            }),
        );
        applyPluginEntries(
            processor,
            getRehypePluginEntries({
                rehypeStepsWrapper,
                rehypeMermaid,
                rehypeMarkdownImageThumbs,
                rehypeShiki,
            }, extraRehypePlugins),
        );
        return processor;
    }

    runtimeRenderHandlers = getRuntimeRenderHandlers({
        hydrateComponents,
        initMermaid,
    });

    themeChangeRenderHandlers = getThemeChangeRenderHandlers({
        rerenderMermaid,
    });

    // ── Reactive rendering ────────────────────────────────────────────────────────

    let html = $state("");
    let containerEl: HTMLElement | undefined;

    /** Strip YAML frontmatter block before rendering. */
    function stripFrontmatter(src: string): string {
        return src.replace(/^---[\r\n][\s\S]*?[\r\n]---[\r\n]?/, "");
    }

    $effect(() => {
        if (!markdown) {
            html = "";
            return;
        }
        const processor = buildProcessor(baseUrl, docsPrefix);
        processor.process(isolateContainers(stripFrontmatter(markdown))).then((vfile) => {
            html = String(vfile);
        });
    });

    // Effect 1: fires when rendered HTML changes (new markdown/page navigation).
    // Uses untrack() for the theme config so theme changes do NOT re-trigger this
    // effect — they are handled exclusively by Effect 2 below.
    $effect(() => {
        const _ = html;
        if (!_ || !containerEl) return;
        const root = containerEl;
        void runRenderHandlers(root, runtimeRenderHandlers, {
            mermaidThemeConfig: untrack(() => activeMermaidThemeConfig),
        }).then(() => {
            if (html === _) untrack(() => onrendered)?.(root);
        });
    });

    // Effect 2: fires when the effective mermaid theme changes (light ↔ dark toggle).
    // Re-renders existing SVGs so that themeVariables (background, darkMode, …)
    // are updated. This is a no-op on initial load because initMermaid has not yet
    // set data-mermaid-src on any element.
    $effect(() => {
        const config = activeMermaidThemeConfig;
        if (!containerEl) return;
        void runRenderHandlers(containerEl, themeChangeRenderHandlers, {
            mermaidThemeConfig: config,
        });
    });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
    class="markdown-renderer markdown-body"
    bind:this={containerEl}
>
    {@html html}
</div>
