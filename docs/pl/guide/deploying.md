---
title: Wdrażanie
order: 6
---

# Wdrażanie

Greg buduje aplikację SPA. Serwer WWW musi zwracać `index.html` dla każdej trasy, która nie odpowiada fizycznemu plikowi.

## Build

```sh
npm run build
```

Wynik trafia do `dist/`:

```
dist/
  index.html
  assets/          ← JS, CSS, fonts (content-hashed)
  search-index.json
  search-index/    ← pliki shardów + manifest dla greg search-server (opcjonalne)
  <pliki z public/>
```

## Generowanie statycznych tras

Domyślnie serwer musi na każdy adres serwisu odpowiadać plikiem `index.html`.
Jeśli hosting tego nie potrafi, zbuduj serwis z osobnym plikiem dla każdej strony:

```sh
greg build:static
```

Polecenie uruchamia `vite build`, a następnie zapisuje `dist/<route>/index.html`
dla każdej znanej strony. Działa to nawet na prostym hostingu statycznym bez
reguł przepisywania.

Każdy plik zawiera tytuł, opis i język swojej strony, więc wyszukiwarki i podglądy
linków w komunikatorach pokazują właściwe dane. Sama treść nadal powstaje
w przeglądarce.

Opis pochodzi z pierwszego z tych miejsc, w którym jest podany:

1. `description` we frontmatterze strony,
2. `hero.tagline` na stronie głównej,
3. pierwszy akapit przed śródtytułami strony,
4. `description` języka w `greg.config.js` albo opis z Twojego `index.html`.

```yaml
---
title: Pierwsze kroki
description: Zainstaluj Grega i napisz pierwszą stronę.
---
```

## Eksport Markdown

Aby wyeksportować rozwinięte pliki Markdown (z includami i snippetami):

```sh
greg build:markdown
```

Domyślnie wynik trafia do `dist/resolved-markdown/`.
Możesz użyć `--docsDir` lub `--outDir`, aby zmienić ścieżki.

## Fallback SPA - konfiguracja serwera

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

Dodaj plik `public/_redirects`:

```
/* /index.html 200
```

Lub użyj `netlify.toml`:

```toml
[[redirects]]
  from   = "/*"
  to     = "/index.html"
  status = 200
```


## Vercel

Dodaj `vercel.json` w katalogu głównym projektu:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```


## GitHub Pages

GitHub Pages nie wspiera fallbacku SPA, więc zbuduj serwis poleceniem
[`greg build:static`](#generowanie-statycznych-tras). Każda strona ma wtedy własny
plik i linki do niej działają.

Dla strony projektu, np. `https://<user>.github.io/<repo>/`, ustaw `base`
w `greg.config.js` na `/<repo>/` (`docsBase` zostaw puste, bo jest liczone względem
`base`), a potem opublikuj katalog `dist/` przez
[GitHub Actions](https://vite.dev/guide/static-deploy#github-pages).

Pod adresem, który nie ma strony, GitHub pokaże własną stronę 404. Jeśli wolisz tę
z Grega, po buildzie skopiuj `dist/index.html` do `dist/404.html`.

## Base path

Jeśli docs są serwowane z subścieżki (np. `https://example.com/my-project/`),
ustaw `base` w `greg.config.js` (jest automatycznie przekazywany do Vite):

```js
export default {
  base: '/my-project/',
  srcDir: 'docs',
  docsBase: 'docs', // opcjonalnie, względem base → /my-project/docs/...
  // ...
}
```

`docsBase` i `srcDir` w pluginach (prefiks URL) są zawsze względne wobec `base`
— nie powtarzaj w nich ścieżki bazowej:

```js
vitePluginSearchIndex({ docsDir: 'docs', srcDir: '/docs' }),
vitePluginSearchServer({ docsDir: 'docs', srcDir: '/docs' }),
```
