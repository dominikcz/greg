---
title: MarkdownDocs Component
---

`MarkdownDocs` is the top-level component that wires together the entire
documentation engine: routing, sidebar navigation, the outline panel, search,
dark/light mode and Carbon Ads.

Mount it in `src/App.svelte`:

```svelte
<script>
    import MarkdownDocs from '@dominikcz/greg'
</script>

<MarkdownDocs srcDir="/" version="1.0.0" />
```


## Props

### `locales` (via `greg.config.js`)

- **Type:** `Record<string, LocaleConfig>`
- **Location:** `greg.config.js` (not a direct `<MarkdownDocs>` prop)

Localization is supported through `greg.config.js`:

- locale keys like `'/'`, `'/pl/'`
- locale-specific `lang`, `title`
- optional locale `label` used in header language switcher
- locale-specific `themeConfig` keys:
  `nav`, `sidebar`, `outline`, `lastUpdatedText`, `langMenuLabel`,
  `sidebarMenuLabel`, `skipToContentLabel`, `returnToTopLabel`,
  `darkModeSwitchLabel`, `lightModeSwitchTitle`, `darkModeSwitchTitle`,
  `docFooter`, `siteTitle`, `logo`, `socialLinks`, `editLink`, `footer`, `aside`, `lastUpdated`

Language switcher behavior:

- appears in the header when two or more locales are defined
- with `i18nRouting: true` (default), preserves current relative page across locales
- with `i18nRouting: false`, switches directly to locale root
- falls back to target locale root when the mapped page does not exist

Locale paths are resolved under `docsBase`:

- if `docsBase = ''`
- locale `'/'` maps to `'/'`
- locale `'/pl/'` maps to `'/pl'`

```js
export default {
  srcDir: 'docs',
  docsBase: '',
  i18nRouting: true,
  locales: {
    '/': {
      lang: 'en-US',
      title: 'Docs',
      themeConfig: {
        nav: [{ text: 'Guide', link: '/guide' }],
        sidebar: [{ text: 'Guide', auto: '/guide' }],
        outline: [2, 3],
        lastUpdatedText: 'Last updated:',
        langMenuLabel: 'Change language',
        sidebarMenuLabel: 'Menu',
        skipToContentLabel: 'Skip to content',
        returnToTopLabel: 'Return to top',
        darkModeSwitchLabel: 'Appearance',
        lightModeSwitchTitle: 'Switch to light theme',
        darkModeSwitchTitle: 'Switch to dark theme',
        docFooter: { prev: 'Previous', next: 'Next' },
      },
    },
    '/pl/': {
      lang: 'pl-PL',
      label: 'Polski',
      title: 'Dokumentacja',
      themeConfig: {
        nav: [{ text: 'Przewodnik', link: '/pl/guide' }],
        sidebar: [{ text: 'Przewodnik', auto: '/guide' }],
        outline: { level: [2, 3], label: 'Na tej stronie' },
        lastUpdatedText: 'Zaktualizowano:',
        langMenuLabel: 'Zmień język',
        sidebarMenuLabel: 'Menu',
        skipToContentLabel: 'Przejdź do treści',
        returnToTopLabel: 'Wróć na górę',
        darkModeSwitchLabel: 'Wygląd',
        lightModeSwitchTitle: 'Przełącz na jasny motyw',
        darkModeSwitchTitle: 'Przełącz na ciemny motyw',
        docFooter: { prev: 'Poprzednia', next: 'Następna' },
      },
    },
  },
}
```

### `srcDir`

- **Type:** `string`
- **Default:** `"/"`

URL prefix used by `<MarkdownDocs>` routing.
In `greg.config.*` use top-level `docsBase` for this value.
Top-level `srcDir` is the physical docs folder (e.g. `docs`).

```svelte
<MarkdownDocs srcDir="/documentation" version="1.0.0" />
```

### `version`

- **Type:** `string`
- **Default:** `""`

Version string displayed as a badge next to the site title in the header.
Pass the package version via Vite's `define`:

```svelte
<!-- Assuming __VERSION__ is defined in vite.config.js -->
<MarkdownDocs srcDir="/" version={__VERSION__} />
```

### `mainTitle`

- **Type:** `string`
- **Default:** `"Greg"`

Name of the project shown in the top-left header.

```svelte
<MarkdownDocs srcDir="/" version="1.0.0" mainTitle="My Project" />
```

### `useDynamicPageTitle`

- **Type:** `boolean`
- **Default:** `true`

Controls browser tab title behavior:

- `true` (default): tab title follows active page title (for example `Getting Started | My Project`)
- `false`: tab title stays fixed to `mainTitle`

```js
export default {
  mainTitle: 'My Project',
  useDynamicPageTitle: false,
}
```

### `shiki.extraLangs`

- **Type:** `string[]`
- **Default:** `[]`

Adds extra syntax-highlighting languages for runtime Shiki.
Unknown ids are ignored safely (code block falls back to plain text highlighting).

```js
export default {
  shiki: {
    extraLangs: ['python', 'sql', 'csharp', 'pascal'],
  },
}
```

Useful aliases include: `py -> python`, `cs` / `c# -> csharp`, `delphi -> pascal`.

### `outline`

- **Type:** `false | number | [number, number] | 'deep' | { level?: …, label?: string }`
- **Default:** `[2, 3]`

Controls the right-side **Outline** (on-this-page) panel.

| Value                                 | Effect                             |
| ------------------------------------- | ---------------------------------- |
| `false`                               | Outline panel is hidden            |
| `2`                                   | Only `h2` headings                 |
| `[2, 3]`                              | `h2` and `h3` headings *(default)* |
| `'deep'`                              | `h2` through `h6`                  |
| `{ level: [2,4], label: 'Contents' }` | Custom range and panel label       |

```svelte
<MarkdownDocs srcDir="/" version="1.0.0" outline="deep" />
```

### `contentMaxWidth`

- **Type:** `string | undefined`
- **Default:** `undefined` (no limit)

Widest the content of a page may get, as a CSS length, for example `'1200px'`.
See [Large screens](/reference/theme#large-screens).

### `imageMaxWidth`

- **Type:** `string | undefined`
- **Default:** `undefined` (no limit)

Widest an image in the content may get, as a CSS length, for example `'900px'`.
See [Large screens](/reference/theme#large-screens).

### `carbonAds`

- **Type:** `{ code: string; placement: string } | undefined`
- **Default:** `undefined`

Displays a [Carbon Ads](https://www.carbonads.net/) block in the outline sidebar.
See the [Carbon Ads reference](/reference/carbon-ads) for details.

```svelte
<MarkdownDocs
  srcDir="/"
  version="1.0.0"
  carbonAds={{ code: 'CWYD42JW', placement: 'myprojectdev' }}
/>
```

### `children`

- **Type:** `Snippet | undefined`

Rendered when the active path does not match any Markdown file (i.e., when a
folder URL has no `index.md`). Useful for a custom landing splash or a
"choose a topic" prompt.

```svelte
<MarkdownDocs srcDir="/" version="1.0.0">
  {#snippet children()}
    <p>👉 Select a page from the sidebar to get started.</p>
  {/snippet}
</MarkdownDocs>
```


## Vite configuration

`vitePluginSearchIndex` must be added to `vite.config.js` to build the
full-text search index:

```js
// vite.config.js
import { vitePluginGregConfig, vitePluginSearchIndex } from '@dominikcz/greg/plugins';

export default defineConfig({
  plugins: [
    svelte(),
    vitePluginGregConfig(), // also defines the $components alias
    vitePluginSearchIndex({ docsDir: 'docs', srcDir: '/' }),
  ],
});
```

| Option     | Description                                                        |
| ---------- | ------------------------------------------------------------------ |
| `docsDir`  | Folder name relative to the project root that contains `.md` files |
| `srcDir` | URL prefix — must match the `srcDir` prop                        |


## svelte.config.js

The markdown pipeline is configured in `svelte.config.js`. The `gregConfig`
object at the top of the file exposes user-facing options:

```js
const gregConfig = {
  markdown: {
    math: false,   // set to true to enable $…$ / $$…$$ rendering via MathJax
  },
};
```

## Runtime extension model

`MarkdownRenderer.svelte` now delegates registry-style extension points to
`src/lib/MarkdownDocs/markdownRendererRuntime.ts` instead of keeping hardcoded
branches inline. This keeps runtime rendering predictable and makes new
features easier to add.

### 1 Component hydration registry

`COMPONENT_REGISTRY` maps a tag name to:

- a Svelte `component`
- a `buildProps(el)` function

This is used for custom component tags like `badge`, `button`, `image`,
`link`, and `codegroup`.

### 2 Markdown plugin registries

The markdown pipeline is assembled from two ordered registries:

- `getRemarkPluginEntries(baseUrl, docsPrefix)`
- `getRehypePluginEntries()`

These cover, among others:

- custom containers (`remarkContainers` + `rehypeContainers`)
- code blocks (`rehypeShiki`, `rehypeCodeTitle`, `rehypeCodeGroup`)
- Mermaid preprocessing (`rehypeMermaid`)
- Steps normalization (`rehypeStepsWrapper`)
- headings/TOC (`rehypeSlug`, `rehypeAutolinkHeadings`, `rehypeTocPlaceholder`)

### 3 Render handlers (post-HTML stage)

After HTML is rendered, handlers are executed from ordered lists:

- `RUNTIME_RENDER_HANDLERS` (full render pass)
- `THEME_CHANGE_RENDER_HANDLERS` (theme-only pass)

Current handlers include component hydration and Mermaid initialization/re-render.

## What to extend where

- Use **component registry** for interactive widgets rendered from custom tags.
- Use **rehype/remark registries** for static HTML transforms.
- Use **render handlers** for browser-only work that needs live DOM access
  (for example diagram engines).
