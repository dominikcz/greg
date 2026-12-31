---
title: Svelte w Markdown
order: 4
---

# Svelte w Markdown

Większość stron to zwykły Markdown: Greg renderuje je w przeglądarce i osadza w nich
swoje komponenty, ale nie uruchamia innego kodu Svelte. Strona, która potrzebuje
więcej (reaktywnego stanu, logiki szablonów albo komponentów z atrybutami `{…}`),
musi to zaznaczyć we frontmatter:

```yaml
---
title: Moja strona
renderer: mdsvex
---
```

Taką stronę kompiluje [mdsvex](https://mdsvex.pngwn.io/) i staje się ona zwykłym
komponentem Svelte. Wszystko poniżej dotyczy takich stron. Obrazy i linki działają
tak samo na obu rodzajach.

## Komponenty auto-importowane

Wbudowane komponenty Greg są dostępne bez `<script>`:

```md
### Status <Badge type="tip" text="stabilne" />

<Features features={[
  { title: 'Szybko', details: 'Shiki podświetla kod podczas builda.' },
  { title: 'Wyszukiwalne', details: 'Fuse.js jest wbudowany.' },
]} />
```

Dostępne komponenty:

`Badge`, `Button`, `Image`, `Link`, `Feature`, `Features`, `Hero`, `SocialLink`, `SocialLinks`, `Steps`, `TeamMember`, `TeamMembers`, `TeamPage`, `TeamPageTitle`, `TeamPageSection`.

## Własny blok `<script>`

```md
<script>
  import { onMount } from 'svelte';
  let now = $state(new Date().toLocaleTimeString());
  onMount(() => setInterval(() => now = new Date().toLocaleTimeString(), 1000));
</script>

Aktualny czas: **{now}**
```

> **Uwaga:** mdsvex nie wspiera `<script module>`. Używaj zwykłego `<script>`.

## Składnia szablonów

```md
{#each items as item}
- {item.name}
{/each}

{#if showNote}
> [!NOTE]
> Ta notatka jest warunkowa.
{/if}
```

## Escapowanie `{` i `}`

Gdy klamry nie są składnią Svelte, escapuj je encjami HTML:

```md
Przekaż obiekt opcji jak `&#123; key: value &#125;`.
```

W kodzie (fenced i inline) klamry są escapowane automatycznie przez `remarkEscapeSvelte`.

## Ograniczenia

- brak wsparcia dla `<script module>` w `.md`,
- `<style>` w `.md` jest przetwarzane przez Svelte i dotyczy całej strony,
- HMR działa dla zmian treści, ale dodanie/usunięcie pliku zwykle wymaga restartu serwera.
