/**
 * The contract for community submissions and the catalog built from them.
 *
 * Themes and plugins live in the repository under `community/`, are reviewed as
 * pull requests, and are indexed into a catalog that BetterGravity can read.
 * Keeping the content in git rather than on a server means every listing has a
 * readable diff and a review attached to it.
 *
 * Everything here is pure: validation takes text and returns findings, so it can
 * be exercised without a filesystem and reused by the runtime later.
 */

import { createHash } from "node:crypto";
import { parseThemeMetadata } from "@bettergravity/theme-api";

export type ContentKind = "theme" | "plugin";

/**
 * One file belonging to a listing.
 *
 * The hash is what lets a client check that what it downloaded is what was
 * reviewed. CI refuses a catalog that does not match the content in the same
 * commit, so a file cannot change without its hash changing in a reviewable
 * diff. It is an integrity check against a stale or truncated download, not a
 * signature: anyone who could alter the content could alter the catalog too.
 */
export interface CatalogFile {
  /** Relative to the listing's own root, and always a plain forward-slash path. */
  readonly name: string;
  readonly bytes: number;
  readonly sha256: string;
}

export interface CatalogEntry {
  /**
   * The file name for a single-file theme (`midnight.css`), the folder name for
   * a folder theme or a plugin (`midnight`). Unique per kind.
   */
  readonly id: string;
  readonly kind: ContentKind;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  readonly author: string;
  /** Where the author publishes it. The repository remains the source of truth. */
  readonly source?: string;
  /** Supported OS platforms (e.g. ["windows"]). Omitted if universal. */
  readonly platforms?: readonly string[];
  /**
   * Repository-relative path to a preview image (e.g.
   * `community/themes/zero-day-terminal/preview.png` or
   * `docs/images/templates/scarlet-protocol.png`).
   */
  readonly preview?: string;
  /**
   * Optional resolved remote preview image URL populated at runtime by clients
   * (not persisted in `community/catalog.json`).
   */
  readonly previewUrl?: string;
  /** Highlighted feature list declared via `@features` or `plugin.json` `features`. */
  readonly features?: readonly string[];
  /**
   * Repository-relative path: the file itself for a single-file theme, the
   * folder otherwise. A client fetches `path` for a single-file theme, whose one
   * file is itself, and `${path}/${file.name}` for everything else.
   */
  readonly path: string;
  readonly bytes: number;
  readonly files: readonly CatalogFile[];
}

export function sha256(content: string | Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}

export interface Catalog {
  readonly schemaVersion: 1;
  readonly generatedAt: string;
  readonly entries: readonly CatalogEntry[];
}

export function isCatalog(value: unknown): value is Catalog {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Catalog>;
  return candidate.schemaVersion === 1 && Array.isArray(candidate.entries);
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export interface Finding {
  /** Errors block a submission. Notes are for the reviewer's attention. */
  readonly severity: "error" | "note";
  readonly message: string;
}

export interface ValidationResult {
  readonly findings: readonly Finding[];
  /** Present only when there are no errors. */
  readonly entry?: CatalogEntry;
}

export const LIMITS = {
  themeBytes: 2 * 1024 * 1024,
  /** A folder theme as a whole. Fonts are the usual reason to need the room. */
  themeFolderBytes: 8 * 1024 * 1024,
  pluginBytes: 4 * 1024 * 1024,
  maxFeatures: 12,
  maxFeatureLength: 120
} as const;

const PREVIEW_IMAGE_EXT = /\.(?:png|jpe?g|webp|gif)$/i;

/** The stylesheet a folder theme starts from, tried in this order. */
export const THEME_ENTRY_FILES = ["theme.css", "index.css"] as const;

/** Lower case, digits, and single hyphens. Keeps ids safe as path segments. */
const SAFE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Anything that could escape the folder it is written into, or that Windows
 * would resolve differently from the forward-slash path the catalog records.
 */
const UNSAFE_PATH = /^[/\\]|^[a-zA-Z]:|\\|(^|\/)\.\.(\/|$)|\u0000/;

function isUnsafeManifestPath(value: string): boolean {
  return UNSAFE_PATH.test(value) || value.includes("..");
}

function hasPluginFile(fileNames: readonly string[], relativePath: string): boolean {
  if (!fileNames.includes(relativePath)) return false;
  const dirPrefix = `${relativePath}/`;
  return !fileNames.some((entry) => entry.startsWith(dirPrefix));
}

const error = (message: string): Finding => ({ severity: "error", message });
const note = (message: string): Finding => ({ severity: "note", message });

function requireText(value: unknown, field: string, findings: Finding[]): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    findings.push(error(`${field} is required.`));
    return "";
  }
  return value.trim();
}

const byteLength = (text: string): number => new TextEncoder().encode(text).length;

const REMOTE_IMPORT = /@import\s+(?:url\(\s*(["']?)([^"')]+?)\1\s*\)|(["'])([^"']+?)\3)/gi;
const REMOTE_URL = /url\(\s*["']?(https?:)?\/\//i;

/**
 * What a stylesheet reaches for over the network.
 *
 * A remote `@import` is how BetterDiscord-style themes work: the file in the
 * repository is a stub, and the real stylesheet is hosted by its author, who can
 * update it without a new submission. That is the point of it, and it is also
 * why it is worth a reviewer's attention rather than a rule: what was reviewed
 * is the stub, not what it will load next month. Only https is accepted; the
 * page itself is https, so the browser would refuse a plain http import anyway.
 */
function reviewRemoteReferences(css: string, findings: Finding[], where = ""): void {
  const prefix = where ? `${where}: ` : "";
  const imports = new Set<string>();
  for (const match of css.matchAll(REMOTE_IMPORT)) {
    const reference = (match[2] ?? match[4] ?? "").trim();
    if (/^(?:https?:)?\/\//i.test(reference)) imports.add(reference);
  }
  for (const reference of imports) {
    if (/^https:\/\//i.test(reference)) {
      findings.push(note(`${prefix}Imports a hosted stylesheet from ${reference}. The review covers this file, not what that link serves.`));
    } else {
      findings.push(error(`${prefix}@import of ${reference} must use https, because Antigravity's page is https and would block it.`));
    }
  }
  if (REMOTE_URL.test(css)) {
    findings.push(note(`${prefix}Loads a remote resource. Check what it is and whether it is needed.`));
  }
}

function validatePreviewPath(
  declared: unknown,
  field: string,
  kindLabel: string,
  findings: Finding[],
  folderFiles?: readonly string[]
): string | undefined {
  if (declared === undefined) return undefined;
  if (typeof declared !== "string" || !declared.trim()) {
    findings.push(error(`${field} must be a non-empty path to an image file.`));
    return undefined;
  }
  const preview = declared.trim();
  if (isUnsafeManifestPath(preview)) {
    findings.push(error(`${field} "${preview}" must stay inside the ${kindLabel} folder.`));
    return undefined;
  }
  if (!PREVIEW_IMAGE_EXT.test(preview)) {
    findings.push(error(`${field} "${preview}" must be a .png, .jpg, .jpeg, .webp, or .gif image.`));
    return undefined;
  }
  if (folderFiles !== undefined && !hasPluginFile(folderFiles, preview)) {
    findings.push(error(`${field} "${preview}" does not exist in the folder.`));
    return undefined;
  }
  return preview;
}

function validateFeaturesList(
  declared: unknown,
  field: string,
  findings: Finding[]
): readonly string[] | undefined {
  if (declared === undefined) return undefined;
  if (!Array.isArray(declared)) {
    findings.push(error(`${field} must be a list of non-empty strings.`));
    return undefined;
  }
  if (declared.length > LIMITS.maxFeatures) {
    findings.push(error(`${field} may contain at most ${LIMITS.maxFeatures} items.`));
  }
  const features: string[] = [];
  for (const item of declared) {
    if (typeof item !== "string" || !item.trim()) {
      findings.push(error(`${field} entries must be non-empty strings.`));
      continue;
    }
    const trimmed = item.trim();
    if (trimmed.length > LIMITS.maxFeatureLength) {
      findings.push(error(`${field} entries must be at most ${LIMITS.maxFeatureLength} characters.`));
      continue;
    }
    features.push(trimmed);
  }
  return features.length > 0 ? features : undefined;
}

interface ThemeIdentity {
  readonly name: string;
  readonly description: string;
  readonly author: string;
  readonly version: string;
  readonly source?: string;
  readonly preview?: string;
  readonly features?: readonly string[];
}

function requireThemeMetadata(
  css: string,
  findings: Finding[],
  folder?: { readonly name: string; readonly fileNames: readonly string[] }
): ThemeIdentity {
  const metadata = parseThemeMetadata(css);
  const name = requireText(metadata.name, "@name", findings);
  const description = requireText(metadata.description, "@description", findings);
  const author = requireText(metadata.author, "@author", findings);
  const version = requireText(metadata.version, "@version", findings);
  const validatedPreview = validatePreviewPath(metadata.preview, "@preview", "theme", findings, folder?.fileNames);
  const preview = validatedPreview ? (folder ? `community/themes/${folder.name}/${validatedPreview}` : validatedPreview) : undefined;
  const features = validateFeaturesList(metadata.features, "@features", findings);
  // Key order is the catalog's serialised order, which `check` compares byte
  // for byte, so it has to stay what it has always been.
  return {
    name,
    description,
    version,
    author,
    ...(metadata.source ? { source: metadata.source } : {}),
    ...(preview ? { preview } : {}),
    ...(features ? { features } : {})
  };
}

export function validateTheme(fileName: string, css: string): ValidationResult {
  const findings: Finding[] = [];

  if (!fileName.toLowerCase().endsWith(".css")) findings.push(error("A theme must be a .css file."));

  const id = fileName.replace(/\.css$/i, "");
  if (!SAFE_ID.test(id)) {
    findings.push(error(`"${fileName}" should be named in lower case with hyphens, such as midnight-blue.css.`));
  }

  const bytes = byteLength(css);
  if (bytes > LIMITS.themeBytes) {
    findings.push(error(`The file is ${Math.round(bytes / 1024)} KB, above the ${LIMITS.themeBytes / 1024} KB limit.`));
  }

  const identity = requireThemeMetadata(css, findings);
  reviewRemoteReferences(css, findings);

  if (findings.some((finding) => finding.severity === "error")) return { findings };

  return {
    findings,
    entry: {
      id: fileName,
      kind: "theme",
      ...identity,
      path: `community/themes/${fileName}`,
      bytes,
      // A theme is its own single file, so the listing can be hashed from the
      // text already in hand. A folder's or a plugin's files have to be supplied.
      files: [{ name: fileName, bytes, sha256: sha256(css) }]
    }
  };
}

export interface ThemeFiles {
  /** Every path inside the folder, relative to it, including directories. */
  readonly fileNames: readonly string[];
  /** Each stylesheet in the folder with its text, so all of them can be read for remote references. */
  readonly stylesheets: readonly { readonly name: string; readonly css: string }[];
  readonly totalBytes: number;
  /** The folder's files with their hashes; the caller does the walking. */
  readonly files: readonly CatalogFile[];
}

/**
 * A folder theme: a theme.css plus the partial stylesheets, fonts, and images
 * it refers to. The runtime folds it into one stylesheet when it loads it, so
 * what is reviewed here is exactly what will be applied.
 */
export function validateThemeFolder(folderName: string, files: ThemeFiles): ValidationResult {
  const findings: Finding[] = [];

  if (!SAFE_ID.test(folderName)) {
    findings.push(error(`"${folderName}" should be named in lower case with hyphens, such as midnight-blue.`));
  }

  const entry = THEME_ENTRY_FILES.map((name) => files.stylesheets.find((sheet) => sheet.name === name)).find(Boolean);
  if (!entry) {
    findings.push(error(`${THEME_ENTRY_FILES.join(" or ")} is missing.`));
    return { findings };
  }

  if (files.totalBytes > LIMITS.themeFolderBytes) {
    findings.push(
      error(`The folder is ${Math.round(files.totalBytes / 1024)} KB, above the ${LIMITS.themeFolderBytes / 1024} KB limit.`)
    );
  }

  if (files.fileNames.some((file) => file === "node_modules" || file.startsWith("node_modules/"))) {
    findings.push(error("Do not commit node_modules. A theme has to be readable exactly as submitted."));
  }

  for (const file of files.files) {
    if (!UNSAFE_PATH.test(file.name)) continue;
    findings.push(error(`"${file.name}" must be a plain path inside the theme folder.`));
  }

  const identity = requireThemeMetadata(entry.css, findings, { name: folderName, fileNames: files.fileNames });
  for (const sheet of files.stylesheets) reviewRemoteReferences(sheet.css, findings, sheet.name);

  if (findings.some((finding) => finding.severity === "error")) return { findings };

  return {
    findings,
    entry: {
      id: folderName,
      kind: "theme",
      ...identity,
      path: `community/themes/${folderName}`,
      bytes: files.totalBytes,
      files: [...files.files].sort((a, b) => a.name.localeCompare(b.name))
    }
  };
}

/** A theme listing is either its one file or a folder of them; the id says which. */
export function isSingleFileTheme(entry: Pick<CatalogEntry, "kind" | "id">): boolean {
  return entry.kind === "theme" && /\.css$/i.test(entry.id);
}

export interface PluginFiles {
  /** Contents of plugin.json, or undefined when the file is missing. */
  readonly manifest: string | undefined;
  /** Every path inside the folder, relative to it, including directories. */
  readonly fileNames: readonly string[];
  /** Source of the resolved entry script, or undefined when it is missing. */
  readonly entrySource: string | undefined;
  readonly totalBytes: number;
  /**
   * The folder's files with their hashes. Unlike a theme, a plugin is more than
   * the one string this package is given, so the caller does the walking.
   */
  readonly files: readonly CatalogFile[];
  /** Each stylesheet in the folder with its text, so remote references can be reviewed. Optional. */
  readonly stylesheets?: readonly { readonly name: string; readonly css: string }[];
}

/** Worth a reviewer's attention rather than grounds for rejection. */
const REVIEW_PATTERNS: readonly { readonly pattern: RegExp; readonly why: string }[] = [
  { pattern: /\beval\s*\(/, why: "uses eval" },
  { pattern: /new\s+Function\s*\(/, why: "builds code with new Function" },
  { pattern: /\bfetch\s*\(|XMLHttpRequest|new\s+WebSocket\s*\(/, why: "makes network requests" },
  { pattern: /\bimport\s*\(/, why: "imports a module dynamically" },
  { pattern: /localStorage|sessionStorage|document\.cookie/, why: "touches browser storage or cookies" }
];

export function validatePlugin(folderName: string, files: PluginFiles): ValidationResult {
  const findings: Finding[] = [];

  if (!SAFE_ID.test(folderName)) {
    findings.push(error(`"${folderName}" should be named in lower case with hyphens, such as word-count.`));
  }

  if (files.manifest === undefined) {
    findings.push(error("plugin.json is missing."));
    return { findings };
  }

  let manifest: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(files.manifest);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    manifest = parsed as Record<string, unknown>;
  } catch {
    findings.push(error("plugin.json is not valid JSON."));
    return { findings };
  }

  const name = requireText(manifest["name"], "name", findings);
  const description = requireText(manifest["description"], "description", findings);
  const version = requireText(manifest["version"], "version", findings);
  const author = requireText(manifest["author"], "author", findings);

  // `styles`: one path or a list. Each must be a .css file inside the folder.
  const declaredStyles = manifest["styles"];
  const styles: string[] = [];
  if (declaredStyles !== undefined) {
    const list = Array.isArray(declaredStyles) ? declaredStyles : [declaredStyles];
    for (const item of list) {
      if (typeof item !== "string" || !item.trim()) {
        findings.push(error("styles must be a path or a list of paths."));
        continue;
      }
      const sheet = item.trim();
      if (isUnsafeManifestPath(sheet)) {
        findings.push(error(`styles "${sheet}" must stay inside the plugin folder.`));
      } else if (!/\.css$/i.test(sheet)) {
        findings.push(error(`styles "${sheet}" must be a .css file.`));
      } else if (!hasPluginFile(files.fileNames, sheet)) {
        findings.push(error(`styles "${sheet}" does not exist in the folder.`));
      } else {
        styles.push(sheet);
      }
    }
  }

  // `swarm`: optional sidecar script injected into Swarm iframes. Must be a .js file inside the folder.
  const declaredSwarm = manifest["swarm"];
  let swarm: string | undefined;
  if (declaredSwarm !== undefined) {
    if (typeof declaredSwarm !== "string" || !declaredSwarm.trim()) {
      findings.push(error("swarm must be a non-empty path to a .js file."));
    } else {
      const script = declaredSwarm.trim();
      if (isUnsafeManifestPath(script)) {
        findings.push(error(`swarm "${script}" must stay inside the plugin folder.`));
      } else if (!/\.js$/i.test(script)) {
        findings.push(error(`swarm "${script}" must be a .js file.`));
      } else if (!hasPluginFile(files.fileNames, script)) {
        findings.push(error(`swarm "${script}" does not exist in the folder.`));
      } else {
        swarm = script;
      }
    }
  }

  // `swarmStyles`: optional list of .css files injected into Swarm iframes.
  const declaredSwarmStyles = manifest["swarmStyles"];
  const swarmStyles: string[] = [];
  if (declaredSwarmStyles !== undefined) {
    if (!Array.isArray(declaredSwarmStyles)) {
      findings.push(error("swarmStyles must be a list of paths."));
    } else {
      for (const item of declaredSwarmStyles) {
        if (typeof item !== "string" || !item.trim()) {
          findings.push(error("swarmStyles entries must be non-empty paths."));
          continue;
        }
        const sheet = item.trim();
        if (isUnsafeManifestPath(sheet)) {
          findings.push(error(`swarmStyles "${sheet}" must stay inside the plugin folder.`));
        } else if (!/\.css$/i.test(sheet)) {
          findings.push(error(`swarmStyles "${sheet}" must be a .css file.`));
        } else if (!hasPluginFile(files.fileNames, sheet)) {
          findings.push(error(`swarmStyles "${sheet}" does not exist in the folder.`));
        } else {
          swarmStyles.push(sheet);
        }
      }
    }
  }

  // The entry script is optional only for a plugin that declares stylesheets
  // or swarm assets and leaves `main` unsaid.
  const declared = manifest["main"];
  const main = typeof declared === "string" && declared.trim() ? declared.trim() : "index.js";
  const scriptOptional = (styles.length > 0 || swarmStyles.length > 0 || swarm !== undefined) && typeof declared !== "string";
  if (isUnsafeManifestPath(main)) {
    findings.push(error(`main "${main}" must stay inside the plugin folder.`));
  } else if (!hasPluginFile(files.fileNames, main) && !scriptOptional) {
    findings.push(error(`main "${main}" does not exist in the folder.`));
  }

  for (const sheet of files.stylesheets ?? []) reviewRemoteReferences(sheet.css, findings, sheet.name);

  if (files.totalBytes > LIMITS.pluginBytes) {
    findings.push(
      error(`The folder is ${Math.round(files.totalBytes / 1024)} KB, above the ${LIMITS.pluginBytes / 1024} KB limit.`)
    );
  }

  if (files.fileNames.some((file) => file === "node_modules" || file.startsWith("node_modules/"))) {
    findings.push(error("Do not commit node_modules. A plugin has to be readable exactly as submitted."));
  }

  // Installing writes these names to disk, so a name that climbs out of the
  // plugin's folder has to be refused here rather than trusted there.
  for (const file of files.files) {
    if (!UNSAFE_PATH.test(file.name)) continue;
    findings.push(error(`"${file.name}" must be a plain path inside the plugin folder.`));
  }

  const source = files.entrySource ?? "";
  for (const { pattern, why } of REVIEW_PATTERNS) {
    if (pattern.test(source)) findings.push(note(`Entry script ${why}.`));
  }

  const declaredPlatforms = manifest["platforms"];
  let platforms: string[] | undefined;
  if (declaredPlatforms !== undefined) {
    const list = Array.isArray(declaredPlatforms) ? declaredPlatforms : [declaredPlatforms];
    platforms = [];
    for (const item of list) {
      if (typeof item !== "string" || !item.trim()) {
        findings.push(error("platforms must be a string or a list of strings."));
        continue;
      }
      platforms.push(item.trim().toLowerCase());
    }
  }

  const previewFile = validatePreviewPath(manifest["preview"], "preview", "plugin", findings, files.fileNames);
  const features = validateFeaturesList(manifest["features"], "features", findings);

  if (findings.some((finding) => finding.severity === "error")) return { findings };

  const declaredSource = manifest["source"];
  return {
    findings,
    entry: {
      id: folderName,
      kind: "plugin",
      name,
      description,
      version,
      author,
      ...(typeof declaredSource === "string" ? { source: declaredSource } : {}),
      ...(platforms && platforms.length > 0 ? { platforms } : {}),
      ...(previewFile ? { preview: `community/plugins/${folderName}/${previewFile}` } : {}),
      ...(features ? { features } : {}),
      path: `community/plugins/${folderName}`,
      bytes: files.totalBytes,
      files: [...files.files].sort((a, b) => a.name.localeCompare(b.name))
    }
  };
}

export function buildCatalog(entries: readonly CatalogEntry[], generatedAt = new Date().toISOString()): Catalog {
  const sorted = [...entries].sort((a, b) => (a.kind === b.kind ? a.id.localeCompare(b.id) : a.kind.localeCompare(b.kind)));
  return { schemaVersion: 1, generatedAt, entries: sorted };
}
