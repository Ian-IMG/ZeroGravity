# Themes

One theme per entry, named in lower case with hyphens. An entry is either a
single `.css` file or a folder with a `theme.css` inside it and whatever that
refers to — partial stylesheets, fonts, images.

```text
themes/
├── midnight.css          a single-file theme
└── gemini-app/           a folder theme
    ├── theme.css         the entry; the header lives here
    ├── parts/menus.css
    └── fonts/…
```

```css
/**
 * @name        Midnight Blue
 * @description A calm dark theme.
 * @author      your name
 * @version     1.0.0
 * @source      https://github.com/Ian-IMG/ZeroGravity
 * @preview     preview.png
 * @features    Deep Midnight Surfaces | Calm Low-Glare Contrast | Slim Scrollbars
 */

:root {
  --primary: #22d3ee !important;
}
```

`@name`, `@description`, `@author`, and `@version` are required. `@source`,
`@preview`, and `@features` are optional:

- `@preview` — relative path to a preview image inside a folder theme
  (`.png`, `.jpg`, `.jpeg`, `.webp`, or `.gif`; no path traversal). Single-file
  themes may omit `@preview` and add `docs/images/templates/<id>.png`, which
  the catalog builder attaches automatically.
- `@features` — pipe-separated (`|`) feature callouts rendered as tags on theme
  cards in Settings and the community catalog.

A theme may `@import` a stylesheet hosted elsewhere over `https`; the reviewer
is told where it points.

Writing one is covered in [the theme guide](../../docs/themes.md). Submission
rules are in [the community README](../README.md).
