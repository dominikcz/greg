---
title: Theme & Styling
---

Greg ships a carefully crafted two-tone design system — a clean purple-accent
**light** theme and a warm ember **dark** theme. Both are configured entirely via
CSS custom properties.


## Dark / light mode

The user's OS preference (`prefers-color-scheme`) is detected on first load.
Greg follows system theme by default and only persists a value in
`localStorage` after a manual toggle.

A light/dark toggle is always visible in the top-right header.

When the user toggles theme manually, Greg switches to manual mode and stores:

- `greg-theme-source = "manual"`
- `greg-theme = "light" | "dark"`

If system mode is active, those keys are removed and Greg follows
`prefers-color-scheme`.

## Theme-aware favicon and header logo

Greg can switch favicon and header logo from app theme state (`data-theme`), not
only from browser/system preference.

If you need this behavior, use separate assets for each theme, for example:

- `/favicon-light.svg`
- `/favicon-dark.svg`

Why two files: a single `favicon.svg` with only
`@media (prefers-color-scheme: dark)` reacts to system theme. It does not always
match an in-app manual toggle.


## CSS variables

All visual properties are controlled through CSS custom properties defined on
`:root` (light) and `[data-theme="dark"]` (dark). Override them in your own
`src/app.css` or inside a `<style>` block to customise the appearance.

### Layout & colours

| Variable                   | Light default | Description                     |
| -------------------------- | ------------- | ------------------------------- |
| `--greg-background`        | `#ffffff`     | Page background                 |
| `--greg-main-background`   | `#ffffff`     | Content area background         |
| `--greg-menu-background`   | `#f8f8f8`     | Sidebar background              |
| `--greg-header-background` | `#ffffff`     | Top header background           |
| `--greg-color`             | `#1a1a2e`     | Primary text colour             |
| `--greg-border-color`      | `#e5e5ea`     | Divider and border colour       |
| `--greg-accent`            | `#646cff`     | Primary brand / accent colour   |
| `--greg-accent-light`      | `#ececf5`     | Soft accent (hover backgrounds) |
| `--greg-header-height`     | `3.5rem`      | Top header height               |
| `--greg-content-max-width` | *(no limit)*  | Widest the content may get      |
| `--greg-image-max-width`   | *(no limit)*  | Widest an image may get         |

### Navigation

| Variable                        | Light default | Description            |
| ------------------------------- | ------------- | ---------------------- |
| `--greg-menu-color`             | `#3d3d3d`     | Sidebar text colour    |
| `--greg-menu-section-color`     | `#7a7a8c`     | Section header colour  |
| `--greg-menu-active-background` | `#646cff`     | Active link background |
| `--greg-menu-active-color`      | `#ffffff`     | Active link text       |
| `--greg-menu-hover-background`  | `#ececf5`     | Hover background       |

### Sidebar splitter

| Variable                                    | Light default | Description                          |
| ------------------------------------------- | ------------- | ------------------------------------ |
| `--greg-splitter-handler-background`        | `#e5e5ea`     | Splitter handle background           |
| `--greg-splitter-handler-color`             | `#7a7a8c`     | Splitter handle icon colour          |
| `--greg-splitter-active-border`             | `#646cff`     | Splitter border colour on hover      |
| `--greg-splitter-active-handler-background` | `#646cff`     | Splitter handle background on hover  |
| `--greg-splitter-active-handler-color`      | `#f8f8f8`     | Splitter handle icon colour on hover |

### Code blocks

| Variable                   | Light default | Description               |
| -------------------------- | ------------- | ------------------------- |
| `--greg-code-background`   | `#f0f0f4`     | Inline code background    |
| `--greg-code-color`        | `#1a1a2e`     | Inline code text colour   |
| `--greg-code-inline-color` | `#e4004a`     | Inline code inline colour |

### Status colours (containers & badges)

| Variable                                                            | Description            |
| ------------------------------------------------------------------- | ---------------------- |
| `--greg-info-border`, `--greg-info-text`, `--greg-info-bg`          | Info container / badge |
| `--greg-tip-border`, `--greg-tip-text`, `--greg-tip-bg`             | Tip container / badge  |
| `--greg-warning-border`, `--greg-warning-text`, `--greg-warning-bg` | Warning                |
| `--greg-danger-border`, `--greg-danger-text`, `--greg-danger-bg`    | Danger                 |

### Outline / TOC

| Variable                | Description                |
| ----------------------- | -------------------------- |
| `--greg-toc-background` | Outline panel background   |
| `--greg-toc-color`      | Section label colour       |
| `--greg-toc-link-color` | Link colour                |
| `--greg-toc-link-hover` | Hover / active link colour |


## Customising the accent colour

```css
/* src/app.css */
:root {
  --greg-accent:       #ff6f61;
  --greg-accent-light: rgba(255, 111, 97, 0.12);
  --greg-menu-active-background: #ff6f61;
}
```


## Resizable sidebar

The left navigation panel is **drag-to-resize**. A vertical splitter between the
sidebar and content area accepts mouse drag events to set the sidebar width.

The splitter includes a centered `EllipsisVertical` handle icon from
`@lucide/svelte` to indicate draggability.

Hover visuals are controlled by splitter-specific CSS variables
(`--greg-splitter-active-border`,
`--greg-splitter-active-handler-background`,
`--greg-splitter-active-handler-color`), so you can style it independently of the
global accent token.


## Large screens

By default the content takes all the space between the sidebar and the outline.
On very wide screens this makes lines hard to read and enlarges images shown at
full width. Set a limit in `greg.config.js`, and the content is centred once
there is more space:

```js
export default {
  contentMaxWidth: '1200px',
}
```

To keep the full width for text and tables, and limit only images, use
`imageMaxWidth`. An image opened with a click still takes the whole window.

```js
export default {
  imageMaxWidth: '900px',
}
```

Both can be used together, and both can be set in CSS too, with
`--greg-content-max-width` and `--greg-image-max-width`; the options win over
them. `contentMaxWidth` does not apply to pages with `layout: home`, which have a
limit of their own.


## Small screens

- Up to **1100px** the "On this page" outline is hidden.
- Up to **900px** the sidebar becomes a drawer, opened with the menu button in
  the header. It also holds the top navigation and the social links, so it is
  available on pages without a sidebar too.

The drawer closes after choosing a page, with <kbd>Esc</kbd>, or by clicking
outside of it. Its button is labelled with `sidebarMenuLabel`.


## Code highlighting theme

Code blocks are highlighted by Shiki. Greg uses dual themes by default:
`github-light` for light mode and `github-dark` for dark mode.

To change themes, edit `svelte.config.js`:

```js
// svelte.config.js
const shikiThemes = {
  light: 'github-light',
  dark: 'github-dark',
};
```

Supported Shiki themes: see [shiki.style/themes](https://shiki.style/themes).
