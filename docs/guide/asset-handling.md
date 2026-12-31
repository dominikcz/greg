---
title: Asset Handling
order: 5
---

# Asset Handling

Greg uses Vite for asset processing, so all standard Vite rules apply.


## Referencing images

### From Markdown

Relative paths are resolved from the location of the `.md` file:

```md
![diagram](./images/diagram.png)
```

By default, Markdown images are rendered as thumbnails. Click an image to open
the full-size preview.

When preview is enabled, a caption is rendered under the thumbnail:
- uses `title` when present,
- otherwise falls back to `alt` text.

You can disable this behavior globally in `greg.config.js`:

```js
export default {
  markdownImagePreview: false,
}
```

Absolute paths are resolved from the project root's `public/` directory:

```md
![logo](/logo.svg)
```

Do not write the site `base` in image paths. Greg adds it for you, so the same
Markdown works at `/` and at `/my-project/`. This also applies to HTML tags
(`<img>`, `<source>`, `<video>`, `<audio>`), the `<Image>` component, and the
`logo`, `hero` and `features` settings.

### From the `public/` folder

Files placed in `public/` are served as-is and are accessible at the root (`/`):

```
public/
  logo.svg         →  /logo.svg
  favicon.ico      →  /favicon.ico
```

They are **not** processed by Vite — no hashing, no transformation.


## Static assets with Vite processing

Assets imported via relative URLs are processed by Vite (content-hash in filename,
tree-shaking, etc.). Inside `.svelte` files use a standard `import`:

```svelte
<script>
  import logo from '../assets/logo.svg';
</script>

<img src={logo} alt="Logo" />
```

In Markdown the recommended approach is to place permanent assets in `public/`
and reference them with absolute paths.


## Inline attributes for sizing

Use the [inline attributes](/guide/markdown/inline-attributes)
syntax to add `width`, `height` or CSS classes directly in Markdown:

```md
![diagram](./schema.png){width=640 height=480}

![icon](/icons/info.svg){class="inline-icon" width=24}
```


## The `<Image>` component

The `<Image>` component shows a different image in the light and in the dark
theme, following the theme switch in the header:

```md
<Image
  src="/logo-light.svg"
  dark="/logo-dark.svg"
  alt="Greg logo"
/>
```

| Prop     | Type              | Description                        |
| -------- | ----------------- | ---------------------------------- |
| `src`    | `string`          | Default (or light-theme) image URL |
| `dark`   | `string?`         | Dark-theme image URL               |
| `class`  | `string?`         | Additional CSS classes             |
| `alt`    | `string?`         | Alt text                           |
| `width`  | `number\|string?` | Element width                      |
| `height` | `number\|string?` | Element height                     |
| `loading` | `'lazy'\|'eager'` | When to download the image; `lazy` by default |

With `lazy` the browser downloads an image when the reader gets near it, and only
the one for the current theme. Set `loading="eager"` to have both ready at once.
