# Plugins

One folder per plugin, named in lower case with hyphens.

```text
word-count/
├── plugin.json
└── index.js
```

```json
{
  "name": "Word Count",
  "description": "Counts words in the composer.",
  "version": "1.0.0",
  "author": "your name",
  "main": "index.js",
  "preview": "preview.png",
  "features": [
    "Live Composer Word & Character Counter",
    "Zero External Dependencies"
  ],
  "source": "https://github.com/Ian-IMG/ZeroGravity"
}
```

`name`, `description`, `version`, and `author` are required. `main` defaults to
`index.js` and must point at a file inside the folder. Optional fields:

- `styles` — relative `.css` files inside the folder (`https://` `@import` is
  allowed and noted for review, as it is for a theme).
- `swarm` & `swarmStyles` — relative `.js` entry and `.css` stylesheets injected
  into Antigravity's `/swarm` sidecar iframes via `SwarmBridge`.
- `preview` — relative preview image inside the folder (`.png`, `.jpg`,
  `.jpeg`, `.webp`, or `.gif`; no path traversal) displayed on plugin cards in
  Settings and the community catalog.
- `features` — array of concise feature highlights rendered as badges so users
  can inspect what the plugin includes before installing or enabling it.
- `source` — URL to the plugin's source repository.

Do not commit `node_modules`, and avoid minified or generated code — a plugin
has to be readable exactly as submitted, because that is what review depends on.

Writing one is covered in [the plugin guide](../../docs/plugins.md) and the
[API reference](../../docs/plugin-api.md). Submission rules are in
[the community README](../README.md).
