---
title: Deploying
order: 6
---

# Deploying

Greg outputs a **single-page application (SPA)**. All URLs are handled
client-side, so the web server must serve `index.html` for every route that
does not match a static file.


## Build

```sh
npm run build
```

The output is placed in `dist/`. It contains:

```
dist/
  index.html
  assets/          ← JS, CSS, fonts (content-hashed)
  search-index.json
  search-index/    ← sharded index files + manifest for greg search-server (optional)
  <any public/ files>
```


## Static route generation

By default every address of the site has to be answered with `index.html`. If your
hosting cannot do that, build the site with a file for every page:

```sh
greg build:static
```

This runs `vite build` and then writes `dist/<route>/index.html` for every known
page. The result works on any static file server without rewrite configuration.

Each file carries the title, description and language of its page, so search
engines and previews of links in chats show the right ones. The content itself is
still rendered in the browser.

The description is taken from the first of these that is there:

1. `description` in the frontmatter of the page,
2. `hero.tagline`, on a home page,
3. the first paragraph above the sections of the page,
4. `description` of the locale in `greg.config.js`, or the one in your `index.html`.

```yaml
---
title: Getting started
description: Install Greg and write your first page.
---
```


## Markdown export

To export resolved Markdown files (with all includes and snippets expanded):

```sh
greg build:markdown
```

The output lands in `dist/resolved-markdown/` by default.
Pass `--docsDir` or `--outDir` to customise paths.


## SPA fallback — server configuration

Configure your server to return `index.html` for all `404` responses.

### Nginx

```nginx
server {
  root /var/www/my-docs/dist;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

### Apache (`.htaccess`)

```apache [httpd.conf]
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

### Caddy

```caddyfile
my-docs.example.com {
  root * /var/www/my-docs/dist
  file_server
  try_files {path} /index.html
}
```


## Netlify

Add a `public/_redirects` file:

```
/* /index.html 200
```

Or use `netlify.toml`:

```toml
[[redirects]]
  from   = "/*"
  to     = "/index.html"
  status = 200
```


## Vercel

Add a `vercel.json` at the project root:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```


## GitHub Pages

GitHub Pages does not support an SPA fallback, so build the site with
[`greg build:static`](#static-route-generation). Every page then has a file of its
own and direct links work.

For a project site such as `https://<user>.github.io/<repo>/`, set `base` in
`greg.config.js` to `/<repo>/` (leave `docsBase` empty — it is resolved relative
to `base`), then publish the generated `dist/` directory with
[GitHub Actions](https://vite.dev/guide/static-deploy#github-pages).

An address without a page gets the 404 page of GitHub. To show that of Greg
instead, copy `dist/index.html` to `dist/404.html` after the build.


## Base path

If your docs are served from a sub-path (e.g. `https://example.com/my-project/`),
set `base` in `greg.config.js` (it is passed to Vite automatically):

```js
export default {
  base: '/my-project/',
  srcDir: 'docs',
  docsBase: 'docs', // optional, relative to base → /my-project/docs/...
  // …
}
```

`docsBase` and the plugin `srcDir` (URL prefix) are always relative to `base`
— do not repeat the base path in them:

```js
vitePluginSearchIndex({ docsDir: 'docs', srcDir: '/docs' }),
vitePluginSearchServer({ docsDir: 'docs', srcDir: '/docs' }),
```
