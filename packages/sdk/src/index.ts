/**
 * `@azphalt/azdk` — the typed surface an azphalt extension is written against.
 *
 * Turns the strings in the spec — capabilities, contributions, params, the UI
 * schema — into a typed API. This package is **types plus thin author helpers
 * only**. The real {@link Host} is provided by a conforming runtime (see
 * `packages/runtime-reference`), which injects it and enforces the capability
 * grants. Nothing here can reach a host engine, camera, sensors, the filesystem,
 * or the network — see the never-list in `spec/capability-model.md`.
 */

/** The package-format / manifest version this SDK targets. */
export const FORMAT_VERSION = "0.1" as const;

/* ───────────────────────────── Manifest ───────────────────────────── */
export type Kind =
  | "asset" | "code" | "mixed" | "app" | "mcp" | "pack" | "skill" | "script" | "composable" | "font"
  // Header kinds with their own validators (validateLlmManifest / validateRoleManifest /
  // validateWorkflowManifest) and live packages in the registry — previously missing from this union.
  | "llm" | "role" | "workflow";
export type Runtime = "js" | "wasm";

/** 
 * Least-privilege surface an extension may request. See `spec/capability-model.md`.
 * `storage` is deliberately absent: it is deferred (not part of 0.1, `spec/capability-model.md`), has
 * no host API, and the registry's security sweep blocks a package that declares it.
 */
export type Capability =
  | "canvas"
  | "layers"
  | "bitmap"
  | "selection"
  | "color"
  | "params"
  | "assets"
  | "time"
  | "audio";

export type AssetType =
  | "brush" | "lut" | "pattern" | "stamp" | "shader" | "transition"
  | "mesh" | "material" | "hdri" | "motion" | "palette"
  | "image" | "video" | "font" | "audio" | "vector"
  // Reusable video/graphic-catalog assets: a title/lower-third `template` and a compositing `overlay`
  // (PNG or animated). They join `transition`, `motion`, `video`, `audio`, `font` as the temporal catalog.
  | "template" | "overlay"
  // A ready-made 3D surface: front/side/top profile curves only (no pixels, no paint). Wire format:
  // `spec/package-format.md` § Surface format. Listed as a pack of surfaces (`kind:"asset"`).
  | "surface"
  | "tflite" | "litert" | "onnx" | "sherpa-bundle" | "model" | "task" | "vosk-bundle";

export interface AssetContribution {
  type: AssetType;
  /** Path into `/assets` inside the `.azp`, or empty if remoteUrl is provided. */
  path: string;
  /**
   * A specific role for generic types (e.g. `type: "tflite", role: "depth"`), routing a model graph
   * to the correct host engine. Open vocabulary — any string is valid — but prefer a blessed
   * {@link ModelRole} where one fits, so routing is consistent across hosts.
   */
  role?: ModelRole;
  /**
   * Normalized, host-neutral parameters, by asset type. Keys are conventions so a value round-trips
   * across hosts; a host ignores keys it doesn't understand. Examples:
   * - `brush`: `spacing`, `angle`, `roundness`
   * - `lut`: `strength` (0..1 dry/wet blend, default 1)
   * - `overlay`: `opacity` (0..1, default 1), `anchor` (`top-left`…`center`…`bottom-right`), `scale`
   * - `template` (title / lower-third): `fields` (named text slots the host fills), `safeArea`
   * - `transition`: host-provided `from`/`to`/`progress`; authored `params.format` (e.g. `gl-transition`)
   */
  params?: Record<string, unknown>;
  /** Optional UI panel path (e.g. assets/ui.json) generated for configurable assets. */
  ui?: string;
  /** Optional tags for filtering in the marketplace (e.g., ["sfx", "impact"]). */
  tags?: string[];
  /** The URL where this asset can be directly downloaded by the host (VSCode header pattern). */
  remoteUrl?: string;
  /**
   * Integrity checksum for a remotely-delivered asset (`remoteUrl`, or a `files[]` member), as
   * **`sha256-<hex>`** — the same lowercase-hex form as `manifest.files` digests. A host MUST verify
   * the downloaded bytes against it before use and reject on mismatch. See
   * `spec/extension-manifest.md` § assets (Remote assets) and `spec/package-format.md` § Signing.
   */
  checksum?: string;
  /** Pre-declared byte size for download progress / headroom checks. */
  byteSize?: number;
  /**
   * Optional self-describing IO / preprocessing descriptor for a model asset (`onnx` | `tflite` |
   * `litert` | `sherpa-bundle`), letting a host preprocess, run the model in its own runtime, and
   * interpret its outputs with no per-model code. See {@link ModelIO}.
   */
  io?: ModelIO;
  /**
   * Multi-part model members (encoder / decoder / tokens / config), each independently bundled-or-remote
   * and checksummed — the additive form of the single `path` / `remoteUrl` for a model that is more
   * than one file (a sherpa-onnx bundle, a Vosk tree). A host materializes them into one directory and
   * routes it by `role`. See {@link ModelFileMember} and `spec/extension-manifest.md` § Multi-file model bundles.
   */
  files?: ModelFileMember[];
  /**
   * Pre-download compatibility requirements for a model asset, so a host can decide whether it can run
   * the model **before** fetching hundreds of MB. All fields optional. See {@link ModelRequirements}.
   */
  requirements?: ModelRequirements;
  /**
   * The delivered model's own license / attribution / usage terms — distinct from the package-level
   * SPDX `license` (which governs the *packaging*). A host surfaces it before install; a registry can
   * filter on it. See {@link ModelLicense}.
   */
  modelLicense?: ModelLicense;
  /**
   * Real-world scale / print metadata for a **visual** asset (`image` | `vector` | `stamp` | `pattern`),
   * so an AR or print host reproduces it at its intended physical size instead of guessing. All optional.
   * See {@link PhysicalMetadata} and `spec/extension-manifest.md` § Physical metadata.
   */
  physical?: PhysicalMetadata;
  /**
   * Usage terms for the asset **content** — attribution and commercial-use — beyond the package's SPDX
   * `license` (which is authoritative). A host surfaces these on the marketplace card; a registry can
   * filter `commercialUse`. The general-content analog of {@link ModelLicense}. See {@link ContentRights}.
   */
  contentRights?: ContentRights;
  /**
   * In a `mixed` package, whether this asset is usable **without** the package's code. Default `true`
   * (standalone data an asset-only host can consume). Set `false` for an asset the code generates or
   * completes at runtime, so an asset-only host skips it instead of installing a broken/empty asset.
   * Ignored for `asset`-kind packages (always standalone). See `spec/extension-manifest.md` § Mixed-package asset independence.
   */
  standalone?: boolean;
}

/**
 * Real-world scale / print metadata for a visual asset, so a spatial (AR) or print host places or tiles
 * it at true size. Every field optional — a host uses what it understands.
 */
export interface PhysicalMetadata {
  /** Intended real-world width, in `unit`. */
  width?: number;
  /** Intended real-world height, in `unit`. */
  height?: number;
  /** Unit for every dimension. **Required whenever any dimension is present** — a bare number is unscalable without it. */
  unit?: "mm" | "cm" | "in";
  /** Dots per inch, for print / raster reproduction. */
  dpi?: number;
  /** Intended tile width (in `unit`) for an asset that tiles across sheets; omit both for single-sheet. */
  tileWidth?: number;
  /** Intended tile height (in `unit`). */
  tileHeight?: number;
}

/**
 * Usage terms for asset **content** (as opposed to the package's SPDX `license`, which stays
 * authoritative). Machine-checkable summary fields a host displays on a marketplace card and a registry
 * can filter on.
 */
export interface ContentRights {
  /** The exact credit string a host displays when the asset is used (e.g. `"Mural © Artist, CC-BY-4.0"`). */
  attribution?: string;
  /** Whether the license requires that attribution be shown. */
  attributionRequired?: boolean;
  /** Machine-checkable summary: may the asset be used commercially? (The SPDX `license` is authoritative.) */
  commercialUse?: boolean;
}

/**
 * A `motion` asset (`type: "motion"`) wire format (`az-motion`).
 * Describes temporal tracks for properties like kinetic typography and complex layer effects (camera, extrusion, spotlights).
 */
export interface MotionPreset {
  /** Map of animatable properties to their keyframes or data bindings. */
  tracks: Record<string, MotionKeyframe[] | MotionBinding>;
}

/** A single keyframe in an `az-motion` track. */
export interface MotionKeyframe {
  /** Normalized `0.0` to `1.0` progression of the clip/preset. */
  time: number;
  /** Property value at this time. */
  value: any;
  /** Curve to the **next** keyframe (`linear`, `ease-in`, `ease-out`, `ease-in-out`, `spring`; defaults to `linear`). */
  easing?: "linear" | "ease-in" | "ease-out" | "ease-in-out" | "spring" | (string & {});
}

/** An AI data binding in an `az-motion` track, providing dynamic runtime evaluation. */
export interface MotionBinding {
  /** The AI feature to bind to (e.g. `audio.rms`, `speech.wps`, `speaker.color`, `face.bottom`, `scene.lightVector`, `inpaint.backgroundTexture`). */
  bind: string;
  /** Optional normalization array `[min, max]` of the expected input range. */
  mapIn?: [number, number];
  /** Optional array `[min, max]` or colors to map the input to. */
  mapOut?: any[];
}

/**
 * One member file of a multi-part model asset. A member is **either** bundled (`path`) **or** remote
 * (`remoteUrl`) — a discriminated union enforces the mutual exclusivity, and requires a `checksum` on a
 * remote member (its only integrity gate). The host materializes all members into one directory routed
 * by the asset's `role`.
 */
export type ModelFileMember = BundledModelFileMember | RemoteModelFileMember;

/** A member whose bytes are bundled in the `.azp` under `path` (integrity-covered by `manifest.files`). */
export interface BundledModelFileMember {
  /** Logical name within the bundle, also its on-disk filename (e.g. `"encoder.onnx"`, `"tokens.txt"`). */
  name: string;
  /** In-package path under `/assets`. */
  path: string;
  remoteUrl?: never;
  /** Optional `sha256-<hex>`; a bundled member is already covered by the `manifest.files` digest. */
  checksum?: string;
  /** Advisory byte size, for per-member progress / headroom. */
  byteSize?: number;
  supportsRange?: never;
}

/** A member fetched from `remoteUrl`; its `checksum` is the integrity gate a host verifies after download. */
export interface RemoteModelFileMember {
  /** Logical name within the bundle, also its on-disk filename (e.g. `"encoder.onnx"`, `"tokens.txt"`). */
  name: string;
  path?: never;
  /** URL to fetch this member from. */
  remoteUrl: string;
  /** `sha256-<hex>` of this member's bytes — a host MUST verify the member against it before use. */
  checksum: string;
  /** Advisory byte size, for per-member download progress / headroom. */
  byteSize?: number;
  /** Hint that `remoteUrl` honors HTTP `Range`, so a host's resumable (partial) download will work. */
  supportsRange?: boolean;
}

/**
 * Pre-download compatibility / requirements for a model asset — the numbers a host needs to say
 * "yes/no" before committing to the transfer (distinct from {@link ModelIO}, which it needs to *run*
 * the model afterward). A host filters/skips on these at plan time; a registry can filter on them too.
 */
export interface ModelRequirements {
  /** Target runtime. Open union — the blessed values autocomplete, any string is valid. */
  runtime?: "llama.cpp" | "onnxruntime" | "tflite" | "litert" | "sherpa-onnx" | (string & {});
  /** Minimum runtime format version — an ONNX opset / TFLite schema floor, e.g. `">=17"`. */
  formatVersion?: string;
  /** Delivered weights' quantization. */
  quantization?: "float32" | "float16" | "int8" | "dynamic" | "q4_k_m" | "q5_k_m" | "q8_0" | "bf16" | "fp16" | (string & {});
  /** Required accelerator: `"cpu"` (runs anywhere) | `"gpu"` | `"nnapi"` | `"coreml"` | `"qnn"`. */
  accelerator?: "cpu" | "gpu" | "nnapi" | "coreml" | "qnn" | (string & {});
  /** Minimum device RAM in MB, so a host can warn before install rather than OOM after. */
  minRamMB?: number;
}

/**
 * A delivered model's own license, attribution, and usage terms — the license that actually governs
 * the user, since a model `.azp` usually bundles third-party weights (CC-BY-NC, gated, RAIL, …) whose
 * terms differ from the package's SPDX `license`. A host MUST surface this before install; a registry
 * can filter on the machine-checkable summary fields.
 */
export interface ModelLicense {
  /** SPDX id, or `"LicenseRef-…"` for a non-SPDX license (e.g. `"CC-BY-NC-4.0"`). */
  spdx?: string;
  /** Machine-checkable summary for filtering / badging: may output be used commercially? */
  commercialUse?: boolean;
  /** Whether the license requires attribution. */
  attributionRequired?: boolean;
  /** The exact credit string a host MUST display (e.g. `"MobileNet-V3 © Google, CC-BY-NC-4.0"`). */
  attribution?: string;
  /** URL to the full license text. */
  url?: string;
  /** Provenance of the weights (e.g. the Hugging Face model page). */
  sourceUrl?: string;
}

/**
 * Canonical task roles for model assets. `role` stays an **open** vocabulary — any string is
 * assignable — but these are the blessed core, so a model tagged e.g. `role: "depth"` routes to the
 * same engine on every conforming host. The trailing `string & {}` keeps arbitrary roles valid while
 * surfacing the blessed set in editor autocomplete.
 */
export type ModelRole =
  | "image-labeling"
  | "object-detection"
  | "face-detection"
  | "subject-segmentation"
  | "matting"
  | "image-embedding"
  | "depth"
  | "super-resolution"
  | "speech-to-text"
  | "audio-event"
  | "highlight-detection"
  // Open-union idiom: `string & {}` keeps `role` assignable from ANY string while the literals above
  // still surface as autocomplete for the blessed core.
  | (string & {});

/** Numeric element type of a model tensor. */
export type TensorDType =
  | "float32" | "float16" | "int8" | "uint8" | "int32" | "int64" | "bool";

/** Memory layout of an image tensor. */
export type TensorLayout = "NCHW" | "NHWC";

/** Channel order for image inputs. */
export type ColorOrder = "RGB" | "BGR";

/**
 * Per-channel input normalization, expressed as **either** mean/std (`(x/255 - mean) / std`) **or**
 * scale/bias (`x * scale + bias`) — never both. Each value is a scalar (applied to every channel) or a
 * per-channel array. Modeled as a mutually-exclusive union so mixing the two pairs is a compile error.
 */
export type Normalization =
  | {
      mean?: number | number[];
      std?: number | number[];
      scale?: never;
      bias?: never;
    }
  | {
      scale?: number | number[];
      bias?: number | number[];
      mean?: never;
      std?: never;
    };

/** Audio framing for a model with an audio input. */
export interface AudioInputSpec {
  /** Required input sample rate in Hz (e.g. 16000). */
  sampleRate: number;
  /** Analysis window length, in samples. */
  window?: number;
  /** Hop / stride between successive windows, in samples. */
  hop?: number;
  /** Channel layout the model expects — a named layout or an explicit channel count (cf. {@link AudioBuffer}). */
  channels?: "mono" | "stereo" | number;
}

/** One model input tensor and how to prepare data for it. */
export interface ModelInput {
  /** Tensor name as the runtime graph exposes it. */
  name?: string;
  /** Shape; use `-1` or `null` for a dynamic/batch dimension (e.g. `[-1, 3, 256, 256]`). */
  shape?: (number | null)[];
  dtype?: TensorDType;
  /** Image layout, when the input is an image tensor. */
  layout?: TensorLayout;
  /** Channel order, when the input is an image tensor. */
  color?: ColorOrder;
  /** Pixel-value normalization to apply before inference. */
  normalization?: Normalization;
  /** Audio framing, when the input is an audio tensor. */
  audio?: AudioInputSpec;
}

/** How an output tensor should be interpreted, so a host reads it without model-specific code. */
export type OutputSemantics = "logits" | "boxes" | "scores" | "mask" | "embedding";

/** One model output tensor and how to decode it. */
export interface ModelOutput {
  /** Tensor name as the runtime graph exposes it. */
  name?: string;
  /** A small semantics tag telling the host how to read this tensor. */
  semantics?: OutputSemantics;
  shape?: (number | null)[];
  dtype?: TensorDType;
  /** Decode parameters the semantics needs (e.g. detector anchors/variances, or `{ decoded: true }`). */
  decode?: Record<string, unknown>;
}

/** Quantization of the delivered weights, so a host can pick a compatible runtime path. */
export interface Quantization {
  /** e.g. `"none"` | `"int8"` | `"float16"` | `"dynamic"`. */
  type?: string;
  /** Optional scale / zero-point — a scalar (per-tensor) or a per-channel array (e.g. int8 ONNX/TFLite). */
  scale?: number | number[];
  zeroPoint?: number | number[];
}

/**
 * An **optional**, self-describing IO / preprocessing descriptor for a model asset (`onnx` | `tflite`
 * | `litert` | `sherpa-bundle`). With it, a host can preprocess, run the model in its own on-device
 * runtime, and interpret the outputs for a whole class of models with **no per-model code**.
 * Everything here is optional: a host uses what it understands and MAY ignore the rest. Paired with
 * `role`, `checksum`, and `byteSize`, a host can decide whether it can run a model *before* downloading
 * it.
 */
export interface ModelIO {
  /** Input tensors and their preprocessing. */
  inputs?: ModelInput[];
  /** Output tensors and their semantics/decoding. */
  outputs?: ModelOutput[];
  /** Labels: a path to a bundled file (or a `remoteUrl`), or an inline array of label strings. */
  labels?: string | string[];
  /** Quantization of the delivered weights. */
  quantization?: Quantization;
}

export interface FilterContribution {
  id: string;
  name: string;
  /** The `entry`-module export the host invokes. */
  entry: string;
  /** Optional UI panel path (see {@link Panel}). */
  ui?: string;
}

export interface ToolContribution {
  id: string;
  name: string;
  entry: string;
  ui?: string;
}

export interface CommandContribution {
  id: string;
  name: string;
  entry: string;
}

/** A transition: a code contribution that blends **two** input frames by a `progress` (0→1). */
export interface TransitionContribution {
  id: string;
  name: string;
  entry: string;
  ui?: string;
}

export interface Contributes {
  filters?: FilterContribution[];
  tools?: ToolContribution[];
  commands?: CommandContribution[];
  transitions?: TransitionContribution[];
}

/**
 * A static store-card preview a host can render **without downloading or executing** the package —
 * a LUT swatch, a brush stroke, a shader still. See `spec/repository-api.md` § Static previews.
 */
export interface PreviewRef {
  /** A still image — an in-package path (e.g. `preview/card.png`) or an `https:` URL. */
  image?: string;
  /** An optional short clip for time-based packages (`transition` / `motion` / `video`) — path or `https:` URL. */
  clip?: string;
  /**
   * Rendered sample strokes — one entry per image, grouped by brush. Every brush in a brush pack gets at
   * least one; a **kinetic** brush (one with a stroke program) gets several, each a different scenario
   * (a speed, a held pen, a burst), so the card shows how it behaves over time, not just one line.
   * Each image is a real render of the brush's own definition, never an icon.
   * See `spec/repository-api.md` § Brush stroke previews.
   */
  strokes?: PreviewStroke[];
  /**
   * Front-profile outlines of the surfaces in a pack of surfaces — one entry per surface, drawn from the
   * surface's own profile data (never a hand-made icon). See `spec/repository-api.md` § Surface previews.
   */
  surfaces?: PreviewSurface[];
}

/** One surface's rendered front outline. See {@link PreviewRef.surfaces}. */
export interface PreviewSurface {
  /** The surface this outline shows — its `params.name` in the manifest's `assets` list. */
  surface: string;
  /** The outline image (SVG) — a root-relative or `https:` URL. */
  image: string;
}

/** One rendered sample stroke of a brush. See {@link PreviewRef.strokes}. */
export interface PreviewStroke {
  /** The brush this stroke shows — its `params.name` in the manifest's `assets` list. */
  brush: string;
  /** A short human label for the scenario, e.g. `"swoop"`, `"hold 3 s"`, `"speed 30/14/6/2 w/s"`. */
  label: string;
  /** The rendered image — an in-package path or an `https:` / root-relative URL. */
  image: string;
}

/**
 * Content-maturity rating a developer declares for their extension (a self-attestation, like a game's
 * age rating). `general` (the default when absent) is shown to everyone; `mature` marks 18+ content a
 * store puts behind an age-confirmation gate. Like {@link Manifest.visibility} this is a discovery/UX
 * signal a store surfaces and gates on — it is not access control, and a store MAY enforce it further.
 */
export type ContentMaturity = "general" | "mature";

/** The root `manifest.json` of a `.azp`. See `spec/extension-manifest.md`. */
export interface Manifest {
  /** Format version, e.g. `"0.1"`. */
  azphalt: string;
  /** Reverse-DNS, globally unique — e.g. `com.hereliesaz.halftone`. */
  id: string;
  name: string;
  /** Semver. */
  version: string;
  kind: Kind;
  /** SPDX id. MIT permits closed/sold extensions; author's choice. */
  license: string;
  /** Minimum host API version, e.g. `">=0.1"`. */
  compat: string;

  description?: string;
  author?: string;
  homepage?: string;

  /**
   * Optional localized `name` / `description` — a BCP-47 language-tag → string map a host picks from
   * by the user's locale, with the flat `name` / `description` as the required fallback. See
   * `spec/repository-api.md` § Localized strings.
   */
  nameLocalized?: Record<string, string>;
  descriptionLocalized?: Record<string, string>;

  assets?: AssetContribution[];
  entry?: string;
  runtime?: Runtime;
  capabilities?: Capability[];
  contributes?: Contributes;

  /**
   * For a `kind: "app"` **companion app** — an Android app or PWA a host launches to perform a function
   * and hand a result back. It carries no `/code` sandbox payload and no `capabilities`; azphalt only
   * standardizes the handoff (declared input → OS transport → declared, validated output). See
   * {@link AppManifest} and `spec/companion-app.md`.
   */
  app?: AppManifest;

  /**
   * For a `kind: "mcp"` **MCP server** package — a header that declares how a host reaches an MCP
   * server (on-device WASI / per-platform native, and/or remote http/sse) and what it offers. Like
   * {@link AppManifest} it carries no `/code` sandbox payload and no `capabilities`; the host's MCP
   * client runs/connects it under user consent. See {@link McpManifest} and `spec/mcp-server.md`.
   */
  mcp?: McpManifest;

  /**
   * For a `kind: "pack"` **extension pack** — a curated collection that *references* other packages by
   * id (a recommended set, or an app's base set). Like {@link AppManifest} / {@link McpManifest} it is a
   * header: no `/code` payload, no `capabilities`, no `assets`. Members may be authored by anyone; each
   * is still resolved and free/paid-gated individually on install. See {@link PackManifest} and
   * `spec/pack.md`.
   */
  pack?: PackManifest;

  /**
   * For a `kind: "skill"` package — a bundle of one or more **agent skills** (instructional
   * `SKILL.md` + optional `scripts`/`references`/`assets`, per the external Agent Skills format) an
   * AI-agent host loads. Like {@link McpManifest} it is a manifest header: no azphalt `capabilities`
   * and no `/code` sandbox `entry`/`runtime` — the payload is instructional text and support files a
   * host's *agent* reads, not code an azphalt runtime executes. See {@link SkillManifest} and
   * `spec/skill.md`.
   */
  skill?: SkillManifest;

  /**
   * For a `kind: "font"` package — one or more compiled **font files** (a family, static or variable)
   * an app installs for its own text rendering or hands to the OS. Like {@link SkillManifest} it is a
   * header that DOES bundle a real payload (`fonts/<file>`), and it declares no azphalt `capabilities`
   * and no `/code` sandbox `entry`/`runtime` — a font is data a text engine reads, never code. See
   * {@link FontManifest} and `spec/font.md`.
   */
  font?: FontManifest;

  /**
   * For a `kind: "script"` package — a native script (bash, Python, PowerShell, …) that runs
   * outside the azphalt sandbox with real OS access, the way a package manager's `.deb`/`pkg`
   * entry does. Like {@link McpManifest} it declares no azphalt `capabilities` and no `/code`
   * sandbox `entry`/`runtime` — a script needs real filesystem/process access to do anything
   * useful, the same reasoning that keeps an MCP server out of the `code` sandbox. Unlike
   * `app`/`mcp`/`pack` it DOES carry a real payload — the script file itself — and unlike `skill`
   * its payload is meant to be *executed*, not read into a prompt. See {@link ScriptManifest} and
   * `spec/script.md`.
   */
  script?: ScriptManifest;

  /**
   * For a `kind: "composable"` package — one or more **UI element descriptions** a host's own
   * already-compiled renderer interprets. Like {@link McpManifest} / {@link AppManifest} / {@link PackManifest}
   * it is a pure manifest *header*: no azphalt `capabilities`, no `/code` sandbox `entry`/`runtime`, and
   * (unlike `skill`/`script`) no bundled payload file at all — every field is inline data. A composable
   * package never carries code or new template ids; it only *selects* a `templateId` from a template
   * library the host already linked at build time. See {@link ComposableManifest} and `spec/composable.md`.
   */
  composable?: ComposableManifest;

  /**
   * Reverse-DNS ids of the host apps this extension targets (e.g. `["com.hereliesaz.graffux"]`).
   * A repository shows an app-scoped package only to a matching app; **absent or empty means the
   * package is global** (available to every app). Scoping is a discovery filter, not access control.
   * See `spec/repository-api.md` § App scoping.
   */
  targetApps?: string[];

  /** A static preview for the store card (see {@link PreviewRef}), surfaced in search responses. */
  preview?: PreviewRef;

  /**
   * Discovery/access visibility (see `spec/marketplace-integrity.md § 3`). Absent ⇒ `public`.
   * - `public` — listed in browse/search (the default).
   * - `unlisted` — resolvable by exact id, hidden from browse/search.
   * - `private` — hidden from browse **and** access-gated at download (needs an entitlement/grant).
   *
   * Like `targetApps`, this is a discovery filter; the download **gate** for `private` is enforced by
   * the repository's authorizer, not by the presence of this field.
   */
  visibility?: "public" | "unlisted" | "private";

  /**
   * The developer's content-maturity self-attestation (see {@link ContentMaturity}). Absent ⇒
   * `general`. `mature` marks 18+ content that a store gates behind an age confirmation before the
   * card/detail is revealed. It rides in the manifest so it travels with the package and is developer-set.
   */
  maturity?: ContentMaturity;

  /** Payload path → SHA-256 digest (integrity; see `spec/package-format.md`). */
  files: Record<string, string>;
}

/* ───────────────────────────── Companion app (`kind: "app"`) ───────────────────────────── */

/** A record where **at least one** of `T`'s keys must be present (the rest optional) — no empty object. */
export type AtLeastOne<T> = Partial<T> & { [K in keyof T]: Required<Pick<T, K>> }[keyof T];

/**
 * The `app` block of a `kind: "app"` package — a **companion app** (Android app or PWA) a host launches
 * to perform a function and hand a result back. It is a manifest *header* describing how to install and
 * invoke an external OS-level app; it grants no azphalt capabilities and runs no sandboxed code. See
 * `spec/companion-app.md`.
 */
export interface AppManifest {
  /** How to install/invoke the app on each platform — **at least one** of `android` / `pwa` is required. */
  platforms: AtLeastOne<{ android: AndroidPlatform; pwa: PwaPlatform }>;
  /**
   * What this app **is**. Defaults to `["companion"]` when absent, so a listing published before this
   * field existed keeps the meaning it was published with.
   *
   * The two roles are opposites — a companion is launched *by* a host to do work; a host *runs*
   * extensions — and an app may be both. See `spec/extension-manifest.md § app`.
   */
  roles?: AppRole[];
  /**
   * The reverse-DNS id this app answers to as a **host**: the one packages name in `targetApps`, and
   * the one it sends as the `app` extra in a browse request. Required when {@link roles} includes
   * `"host"`, forbidden otherwise.
   *
   * Declared rather than derived because nothing in a listing implies it. A package `id` and the
   * OS-level `packageId` are already independent, and this is independent of both again: it names the
   * app extensions were *written for*, which need not be the app the listing describes. Apps get
   * renamed and get split in two, and the id in existing `targetApps` follows the extension surface,
   * not the name. A directory that guessed would point users at the wrong app and look right doing it.
   */
  hostId?: string;
  /**
   * The functions the companion offers the host, each a declared input → transport → validated output.
   * Required when {@link roles} includes `"companion"` (the default); a host-only listing has nothing
   * to hand off and omits it.
   */
  handoffs?: Handoff[];
}

/**
 * What a `kind: "app"` package describes — see {@link AppManifest.roles}.
 *
 * `companion`: an app a host launches to perform a function and hand a result back
 * (`spec/companion-app.md`). `host`: an app that runs azphalt extensions, listed so a storefront can
 * point a user at somewhere to install one (`spec/web-handoff.md § Host directory`).
 */
export type AppRole = "companion" | "host";

/**
 * The reduced `app` block carried on a browse summary — see {@link PackageSummary.app} and
 * `spec/repository-api.md` § The `app` summary. `handoffs` is deliberately absent.
 */
export interface AppSummary {
  /** Always explicit here: a repository resolves the `["companion"]` default before serving. */
  roles: AppRole[];
  /** Present when {@link roles} includes `"host"` — the id packages name in `targetApps`. */
  hostId?: string;
  platforms?: AppManifest["platforms"];
}

/** Reduce a full {@link AppManifest} to the {@link AppSummary} a browse response carries. */
export function toAppSummary(app: AppManifest): AppSummary {
  return {
    roles: app.roles?.length ? app.roles : ["companion"],
    ...(app.hostId ? { hostId: app.hostId } : {}),
    ...(app.platforms ? { platforms: app.platforms } : {}),
  };
}

/** Whether an {@link AppManifest} claims a role, applying the `["companion"]` default for an absent list. */
export function hasAppRole(app: Pick<AppManifest, "roles">, role: AppRole): boolean {
  const roles = app.roles?.length ? app.roles : (["companion"] as AppRole[]);
  return roles.includes(role);
}

/**
 * The `.azp` media type — `spec/package-format.md § Media type`, its one normative definition.
 *
 * Exported so the string has a single source in code as well as in prose. A server MUST send this; a
 * receiver MUST NOT validate on it (the digests and signature inside the package are what decide
 * trust, and they do not depend on who transported the bytes).
 */
export const MEDIA_TYPE = "application/vnd.azphalt.package";

/**
 * The pre-RFC-6648 media type some deployments still emit.
 *
 * A client SHOULD accept it for compatibility with servers predating
 * `spec/package-format.md § Media type`; a server MUST NOT send it.
 */
export const MEDIA_TYPE_DEPRECATED = "application/x-azphalt";

/** Android target: the Play package id + install pointer for a companion app. */
export interface AndroidPlatform {
  /** Play package id — the intent target and install identity, e.g. `"com.acme.arstencil"`. */
  packageId: string;
  /** Minimum Android SDK level the app needs. */
  minSdk?: number;
  /**
   * The **version floor** — the lowest Play `versionCode` (the app's monotonic integer version) a host
   * accepts. A companion is submitted *as the lowest allowed version*, so this is the minimum: a host
   * with an installed app whose `versionCode` is **below** this deep-links `install` to update **before**
   * launching a handoff. Omit to accept any installed version. See `spec/companion-app.md § Versioning`.
   */
  minVersionCode?: number;
  /**
   * Store URL a host deep-links to when the app isn't installed — typically the Google Play listing
   * (`https://play.google.com/store/apps/details?id=<packageId>`, or a `market://` deep link). A
   * companion app MUST be linkable and installable from a store; the host opens this to install before
   * launching the handoff (spec/companion-app.md § Transports — Android).
   */
  install?: string;
}

/** PWA target: the installable web app + the share endpoint the host POSTs input to. */
export interface PwaPlatform {
  /** The PWA's web app manifest URL — for *install* only. */
  manifestUrl?: string;
  /** The PWA's start URL. */
  startUrl?: string;
  /**
   * The **version floor** for the PWA. A PWA has no native version and always serves latest, so azphalt
   * versions it by its **deployment date-time** — an ISO-8601 UTC instant (e.g. `"2026-07-14T18:00:00Z"`)
   * — which provides the floor: a host requires the live deployment's advertised version to be **at or
   * after** this instant. Omit to accept the current deployment. See `spec/companion-app.md § Versioning`.
   */
  version?: string;
  /**
   * The endpoint the host POSTs handoff input to (Web Share Target-style), declared here so the host
   * never has to fetch the web manifest cross-origin (CORS). A per-handoff transport MAY override it.
   */
  shareTargetUrl?: string;
}

/** One function a companion offers: a declared input, per-platform transport, and a declared output. */
export interface Handoff {
  /** Stable id within the package. */
  id: string;
  /** The host action this registers (open vocabulary; e.g. `capture` · `edit-image` · `generate`). */
  action: string;
  /** Human-readable label. */
  name?: string;
  /** What the host hands off. Omit for a no-input handoff. */
  input?: HandoffIO;
  /** What the companion returns. Omit for a `fire-and-forget` handoff (no return). */
  output?: HandoffIO;
  /**
   * An optional **per-handoff** version floor that *raises* the platform floor for this one function —
   * used when a handoff was added or changed in a later app release (e.g. a new capability shipped in
   * app `versionCode` 500). A host requires the installed/deployed app to meet the higher of the
   * platform floor ({@link AndroidPlatform.minVersionCode} / {@link PwaPlatform.version}) and this. See
   * `spec/companion-app.md § Versioning`.
   */
  minAppVersion?: { android?: number; pwa?: string };
  /** Per-platform mechanics — **at least one** transport (matching a listed platform) is required. */
  transport: AtLeastOne<{ android: AndroidTransport; pwa: PwaTransport }>;
}

/**
 * The shape of a handoff's input or output: normalized azphalt **assets** (by `AssetType`, in their
 * pinned wire format) and/or structured **params** (a JSON object; a value like `"number?"` marks an
 * optional typed field). A host validates a returned asset/params against this before use.
 */
export interface HandoffIO {
  assets?: AssetType[];
  params?: Record<string, string>;
}

/** Android transport: an intent action + the MIME types the result may carry. */
export interface AndroidTransport {
  /** The `Intent` action the host launches (for result). */
  intentAction: string;
  /** MIME types a returned asset may use, e.g. `["image/png", "image/svg+xml"]`. */
  resultMimeTypes?: string[];
}

/** PWA transport: the share endpoint + how the companion returns (default `postMessage`). */
export interface PwaTransport {
  /** Overrides {@link PwaPlatform.shareTargetUrl} for this handoff. */
  shareTargetUrl?: string;
  /** How the result comes back: `postMessage` (default round-trip) or `fire-and-forget` (no return). */
  return?: { kind: "postMessage" | "fire-and-forget" };
}

/* ───────────────────────────── MCP server (`kind: "mcp"`) ───────────────────────────── */

/**
 * The `mcp` block of a `kind: "mcp"` package — an **MCP server** a host connects to. Like a companion
 * app it is a manifest *header*: it declares how to reach the server (on-device or remote) and what it
 * offers, carries no `/code` sandbox payload and no azphalt `capabilities`, and the host's MCP client
 * runs/connects it under user consent. On-device is first-class on every platform (mobile included);
 * remote is the fallback. See `spec/mcp-server.md`.
 */
export interface McpManifest {
  /** Values the host prompts for at connect time and substitutes as `${input:<id>}`. Never stored in the package. */
  inputs?: McpInput[];
  /** One or more logical servers — at least one is required. */
  servers: McpServer[];
  /** Descriptive advertisement of what the server exposes — powers the store card and a host pre-check. */
  offers?: McpOffers;
}

/** One value the host prompts the user for at connect time (mirrors VS Code's `inputs`). */
export interface McpInput {
  /** Stable id, referenced elsewhere in the block as `${input:<id>}`. */
  id: string;
  /** Prompt kind. `promptString` is the only blessed value in 0.1; the union stays open for later. */
  type: "promptString" | (string & {});
  /** Human-readable prompt description. */
  description?: string;
  /** Whether the entered value is a secret (masked, not echoed). */
  password?: boolean;
}

/**
 * One logical MCP server. **At least one** of `local` / `remote` is required; a host runs the first
 * transport it supports, preferring on-device (`local.wasi` → `local.platforms.<platform>` → `remote`).
 */
export interface McpServer {
  /** Stable id within the package. */
  id: string;
  /** On-device transport — preferred on every platform. At least one of `wasi` / `platforms` when present. */
  local?: McpLocalTransport;
  /** Remote transport — any platform, chosen only when the author/user wants it. */
  remote?: McpRemoteTransport;
}

/** The on-device transport: a portable WASI target and/or per-platform native launch descriptors. */
export interface McpLocalTransport {
  /** Portable: runs on-device on desktop AND mobile via the host's WASI runtime. */
  wasi?: McpWasiServer;
  /** Per-platform native launch descriptors — at least one when present. */
  platforms?: AtLeastOne<{ desktop: McpDesktopLaunch; android: McpAndroidLaunch }>;
}

/**
 * A WASI MCP server delivered as a WASM module — bundled (`module` is an in-package path) or a remote
 * header (`module` is `""` with `remoteUrl` + `checksum`, the same pattern as a large model asset). The
 * host runs it in its WASI runtime with the OS/host permissions in `grants`, consented by the user —
 * these are NOT azphalt editor capabilities.
 */
export interface McpWasiServer {
  /** In-package path to the `.wasm` module, or `""` when delivered via `remoteUrl`. */
  module: string;
  /** URL to fetch the module from when `module` is `""`. */
  remoteUrl?: string;
  /** `sha256-<hex>` of the remote module — a host MUST verify before running. Required with `remoteUrl`. */
  checksum?: string;
  /** Advisory byte size of the remote module. */
  byteSize?: number;
  /** Server args (may contain `${input:<id>}` references). */
  args?: string[];
  /** Environment variables (values may contain `${input:<id>}`; no literal secrets). */
  env?: Record<string, string>;
  /** Host/WASI-level permissions the server requests, user-consented (e.g. `fs:read`, `fs:write`, `net`). */
  grants?: string[];
}

/** A desktop native launch (VS Code parity): a command line the host spawns for a stdio server. */
export interface McpDesktopLaunch {
  /** Executable, e.g. `"npx"`. */
  command: string;
  /** Arguments (may contain `${input:<id>}` references). */
  args?: string[];
  /** Environment variables (values may contain `${input:<id>}`; no literal secrets). */
  env?: Record<string, string>;
}

/**
 * An Android native launch descriptor for an on-device server. Its exact shape is still being settled
 * (`spec/mcp-server.md § Open questions`); 0.1 carries a launch component the host resolves.
 */
export interface McpAndroidLaunch {
  /** A bundled/installed component or host-runtime entry the host launches to run the server on-device. */
  component: string;
  /** Arguments (may contain `${input:<id>}` references). */
  args?: string[];
}

/** A remote MCP server reached over HTTP or SSE. */
export interface McpRemoteTransport {
  /** Transport protocol. */
  type: "http" | "sse";
  /** Endpoint URL. */
  url: string;
  /** Request headers (values may contain `${input:<id>}`; no literal secrets). */
  headers?: Record<string, string>;
}

/** Descriptive advertisement of what the server exposes (advisory — the live MCP handshake is authoritative). */
export interface McpOffers {
  /** Tool names the server exposes, or a boolean presence flag. */
  tools?: string[] | boolean;
  /** Resource names, or a presence flag. */
  resources?: string[] | boolean;
  /** Prompt names, or a presence flag. */
  prompts?: string[] | boolean;
}

/* ───────────────────────────── Pack (kind: "pack") ───────────────────────────── */

/**
 * An **extension pack** (`kind: "pack"`) — a curated collection that references other packages, e.g. a
 * "recommended" set or an app's "base set". A pack carries **no payload of its own**: it is a signed
 * manifest listing member packages by id (each possibly authored by someone else). A host resolves each
 * member from a repository and installs it through the normal path, honoring the member's own free/paid
 * gate. See `spec/pack.md`.
 */
export interface PackManifest {
  /** The member packages, in the order a host should present them. At least one is required. */
  entries: PackEntry[];
}

/** One member of a {@link PackManifest} — a reference to another package, not a copy of its bytes. */
export interface PackEntry {
  /** Reverse-DNS id of the member package (may belong to a different author). */
  id: string;
  /**
   * Optional exact version to pin. Absent = resolve the member's **latest** at install time (the pack
   * tracks the member as it evolves). Pin when the pack depends on a specific version's behavior.
   */
  version?: string;
  /**
   * `true` ⇒ part of the **base set**: a host installs it by default with the pack. `false` / absent ⇒
   * **recommended**: surfaced for the user to opt into. Lets one pack express both "install these" and
   * "you might also like these".
   */
  required?: boolean;
  /** Optional short human note shown beside the member (why it's in the pack). */
  note?: string;
}

/* ───────────────────────────── Skill (kind: "skill") ───────────────────────────── */

/**
 * The `skill` block of a `kind: "skill"` package — one or more **agent skills** an AI-agent host
 * loads. Like {@link McpManifest} / {@link AppManifest} it is a manifest *header*: it carries no
 * `/code` sandbox payload and no azphalt `capabilities`. Unlike those, it DOES bundle a real
 * payload — each entry's `SKILL.md` (and optional `scripts/`/`references/`/`assets/`) lives in the
 * package at `skills/<id>/`, discovered the same way an Agent Plugins package discovers skills. The
 * `SKILL.md` format itself is defined by the external Agent Skills specification
 * (agentskills.io/specification), not by azphalt; this block only advertises what's bundled, for the
 * store card and a host's browse list. See `spec/skill.md`.
 */
export interface SkillManifest {
  /** One or more bundled skills — at least one is required. */
  skills: SkillEntry[];
}

/**
 * One skill bundled at `skills/<id>/SKILL.md` in the package payload. `name` / `description` mirror
 * the `SKILL.md` frontmatter and are **advisory** — a host that parses `SKILL.md` treats it, not this
 * entry, as authoritative; the fields exist here so a store card / browse list can show them without
 * extracting and parsing every bundled skill.
 */
export interface SkillEntry {
  /** Directory name under `skills/` — the package payload has `skills/<id>/SKILL.md`. */
  id: string;
  /** Human-readable name, mirroring the `SKILL.md` frontmatter `name`. */
  name?: string;
  /** Short description, mirroring the `SKILL.md` frontmatter `description`. */
  description?: string;
}

/* ───────────────────────────── Font (kind: "font") ───────────────────────────── */

/** The container formats a bundled font file may have. `ttf`/`otf` are SFNT (either outline flavour); `woff2` is Brotli-compressed SFNT. */
export type FontFormat = "ttf" | "otf" | "woff2";

/** One design axis of a variable font, as its `fvar` table declares it. */
export interface FontAxis {
  /** The four-character OpenType axis tag (`wght`, `wdth`, `slnt`, a custom `SERF`, …). */
  tag: string;
  /** Human-readable axis name (advisory; the font's `name` table is authoritative). */
  name?: string;
  min: number;
  /** The default instance's value on this axis. `min <= default <= max`. */
  default: number;
  max: number;
}

/** One bundled font file ("face" in CSS terms) at `fonts/<name>.<format>`. */
export interface FontFaceEntry {
  /** In-package path, under `fonts/`, listed in `manifest.files`. */
  path: string;
  format: FontFormat;
  /** Style name, e.g. `Regular`, `Bold Italic` (advisory). */
  style?: string;
  /** CSS-style weight `1..1000` of a static face (advisory; a variable face ranges over its `wght` axis). */
  weight?: number;
  italic?: boolean;
  /** True for a variable font. Then {@link axes} lists every axis; false/absent means a static face with no axes. */
  variable?: boolean;
  axes?: FontAxis[];
}

/**
 * The `font` block of a `kind: "font"` package. The family is what a user picks; each face is a file.
 * The metadata exists so a store card / host browse list can show a family, its axes and a specimen
 * without extracting the font; where a font file declares the same facts (an `fvar` table), the file is
 * authoritative and `verifyAzp` cross-checks the two. See `spec/font.md`.
 */
export interface FontManifest {
  /** The family name a user sees and an app registers the faces under. */
  family: string;
  /** Who drew it (free text; `manifest.author` remains the publisher). */
  designer?: string;
  /** ISO 15924 script codes the family covers, e.g. `["Latn", "Cyrl"]`. */
  scripts?: string[];
  /** BCP 47 language tags the family is designed for, e.g. `["en", "fr"]`. */
  languages?: string[];
  /** A short specimen line a store card sets in the font (<= 200 characters). */
  sampleText?: string;
  /** One or more files; at least one is required. */
  faces: FontFaceEntry[];
}

/** The reduced `font` block a browse summary carries: enough for a card, never the file list. */
export interface FontSummary {
  family: string;
  designer?: string;
  /** True when any face is variable. */
  variable: boolean;
  /** Union of the axis tags across variable faces, in first-seen order. */
  axes: string[];
  /** Number of bundled faces. */
  faces: number;
  scripts?: string[];
  sampleText?: string;
}

/** Reduce a full {@link FontManifest} to the {@link FontSummary} a browse response carries. */
export function toFontSummary(font: FontManifest): FontSummary {
  const axes: string[] = [];
  for (const face of font.faces ?? []) for (const a of face.axes ?? []) if (!axes.includes(a.tag)) axes.push(a.tag);
  return {
    family: font.family,
    ...(font.designer ? { designer: font.designer } : {}),
    variable: (font.faces ?? []).some((f) => f.variable === true),
    axes,
    faces: (font.faces ?? []).length,
    ...(font.scripts?.length ? { scripts: font.scripts } : {}),
    ...(font.sampleText ? { sampleText: font.sampleText } : {}),
  };
}

/* ───────────────────────────── Script (kind: "script") ───────────────────────────── */

/**
 * The `script` block of a `kind: "script"` package — a native script that runs outside the
 * azphalt sandbox with real OS access, installed the way a package manager's own package is: the
 * host resolves {@link dependencies} (installing anything missing) before making the script
 * runnable. Like {@link McpManifest} it is a manifest header carrying no azphalt `capabilities`
 * and no `/code` `entry`/`runtime` — the host's own OS/package-manager access governs it, never an
 * azphalt editor capability. Unlike `app`/`mcp`/`pack` it bundles a real payload (the script file
 * itself), and unlike `skill` that payload is meant to be executed, not read into a prompt. See
 * `spec/script.md`.
 */
export interface ScriptManifest {
  /**
   * The interpreter/runtime the script needs, e.g. `"bash"`, `"python3"`, `"pwsh"`. Open
   * vocabulary — a host maps this to an actual executable on its platform (and, when the same
   * name also appears in {@link dependencies}, to the package that provides it).
   */
  interpreter: string;
  /** In-package path to the script payload, e.g. `"script/main.sh"`. */
  entry: string;
  /**
   * The name the script should be callable as once installed (e.g. on `PATH`), if different from
   * an id-derived default. Absent means the host picks a reasonable default from `id`/`name`.
   */
  command?: string;
  /** Default arguments passed on every invocation, before any caller-supplied ones. */
  args?: string[];
  /**
   * System packages the script needs, namespaced by package manager (`"apt"`, `"brew"`, `"apk"`,
   * …) — open vocabulary, like {@link McpWasiServer.grants}. A host installs only the namespace(s)
   * it understands and ignores the rest; a script needing nothing beyond what's already on the
   * host (e.g. a `bash` script on a host that always has `bash`) omits this entirely. The
   * interpreter's own package is an ordinary entry here when it might not already be present —
   * declaring `dependencies: { apt: ["python3"] }` for `interpreter: "python3"` is expected, not
   * redundant: `interpreter` says what to run the script *with*, `dependencies` says what must be
   * *installed* first, and they commonly name the same package for exactly that reason.
   */
  dependencies?: Record<string, string[]>;
}

/* ───────────────────────────── Composable (kind: "composable") ───────────────────────────── */

/**
 * The `composable` block of a `kind: "composable"` package — one or more **UI element
 * descriptions** a host's own already-compiled renderer interprets. Unlike every other real-payload
 * kind ({@link SkillManifest}, {@link ScriptManifest}) this carries **no bundled file** — it is a pure
 * header, like {@link McpManifest} / {@link AppManifest} / {@link PackManifest}, because every field is
 * inline data rather than a path into the package. There is no bytecode anywhere in this block: only
 * a `templateId` selecting from a library the host already linked at build time, plus the host's own
 * design-token values to apply to it. See `spec/composable.md`.
 */
export interface ComposableManifest {
  /**
   * The build-resolved template library this package's `templateId` values are drawn from — purely
   * descriptive metadata for display/matching. azphalt never fetches, verifies, or resolves it; the
   * host's own build system (Gradle, npm, …) already did.
   */
  library: ComposableLibrary;
  /** One or more UI elements this package describes — at least one is required. */
  elements: ComposableElement[];
}

/** A package-manager coordinate naming the template library a composable package was authored against. */
export interface ComposableLibrary {
  /** The library's group/namespace, e.g. a Gradle/Maven `groupId` or an npm scope. */
  group: string;
  /** The library's artifact/module name. */
  artifact: string;
  /** The version this package was authored against. Advisory — a host resolves against whatever it linked. */
  version?: string;
}

/**
 * One UI element: a `templateId` from the declared {@link ComposableManifest.library}, the host's own
 * token values to render it with, what it does, and a checkable declaration of what it's *for*. Every
 * field beyond `id` is **open vocabulary** — azphalt validates only non-emptiness; a host maps each
 * value into its own template/token/action system.
 */
export interface ComposableElement {
  /** A directory-safe id identifying the element within the package, unique within it. Not a payload path. */
  id: string;
  /** The id of a template the named library provides. Open vocabulary, defined entirely by that library. */
  templateId: string;
  /** The host's color-role token (e.g. one of a host's named hues, or a "caps" variant). Host-defined. */
  hue: string;
  /** The host's surface-shape token, e.g. `recordTile` / `note` / `capsule`. Host-defined. */
  surface: string;
  /** The host's type-scale step, e.g. `hero` / `section` / `lead` / `body` / `capsule` / `eyebrow` / `endCap` / `micro`. Host-defined. */
  scale: string;
  /** What the element does — the user-facing action it performs (e.g. `create`, `delete`, `send`). Host-defined. */
  act: string;
  /**
   * A checkable declaration of the real jobs this element does — plain-language statements of what
   * it's *for*, not how it looks (e.g. `"confirms a destructive action"`). At least one is required.
   * azphalt validates only that each entry is a non-empty string; judging whether a job claim holds is
   * a host/reviewer concern.
   */
  jobs: string[];
}

/* ───────────────────────────── UI schema ───────────────────────────── */
export interface SliderControl {
  type: "slider";
  key: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  default: number;
}

export interface NumberControl {
  type: "number";
  key: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  default: number;
}

export interface ToggleControl {
  type: "toggle";
  key: string;
  label: string;
  default: boolean;
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectControl {
  type: "select";
  key: string;
  label: string;
  options: SelectOption[];
  default: string;
}

export interface ColorControl {
  type: "color";
  key: string;
  label: string;
  /** `#RRGGBB`, or `#RRGGBBAA` when {@link ColorControl.alpha} is set (an 8-digit hex carries alpha). */
  default: string;
  alpha?: boolean;
}

export interface TextControl {
  type: "text";
  key: string;
  label: string;
  default: string;
  placeholder?: string;
}

export interface ButtonControl {
  type: "button";
  key: string;
  label: string;
  /** Fires this action on the entry export. */
  action: string;
}

export interface GroupControl {
  type: "group";
  key: string;
  label: string;
  controls: Control[];
}

export type Control =
  | SliderControl
  | NumberControl
  | ToggleControl
  | SelectControl
  | ColorControl
  | TextControl
  | ButtonControl
  | GroupControl;

/** A control panel the host renders as native widgets. See `spec/ui-schema.md`. */
export interface Panel {
  controls: Control[];
}

/* ───────────────────────────── Pixels ───────────────────────────── */

/** Bits per channel of a {@link Bitmap}. `8` (the default) or `16`. */
export type BitDepth = 8 | 16;

/**
 * An image buffer crossing the host boundary. Straight (non-premultiplied) alpha, RGBA, row-major,
 * tightly packed. Mutated in place on the hot path — see the image-buffer ABI in
 * `spec/capability-model.md`.
 *
 * **Depth is opt-in and defaults to 8.** Regardless of depth the buffer holds 4 channels per pixel,
 * so the element count is always `width * height * 4`; what changes is the element type:
 * - `depth` absent or `8` ⇒ `data` is a `Uint8ClampedArray`, channels `0–255`.
 * - `depth === 16` ⇒ `data` is a `Uint16Array`, channels `0–65535`.
 *
 * The *byte* stride therefore depends on depth (`width * 4 * bytesPerChannel(depth)`), but the
 * element-length invariant is depth-independent. Use {@link maxChannelValue} to scale between depths.
 */
export interface Bitmap {
  data: Uint8ClampedArray | Uint16Array;
  width: number;
  height: number;
  /** Bits per channel; absent ⇒ 8. */
  depth?: BitDepth;
}

/** The effective bit depth of a bitmap (absent ⇒ 8). */
export function bitDepth(bitmap: Pick<Bitmap, "depth">): BitDepth {
  return bitmap.depth ?? 8;
}

/** Bytes per channel for a depth: 1 at 8-bit, 2 at 16-bit. */
export function bytesPerChannel(depth: BitDepth): number {
  return depth === 16 ? 2 : 1;
}

/** The maximum channel value for a depth: 255 at 8-bit, 65535 at 16-bit. */
export function maxChannelValue(depth: BitDepth): number {
  return depth === 16 ? 65535 : 255;
}

/** Channels 0–255 (8-bit reference range). */
export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

/* ───────────────────────────── Host surface ───────────────────────────── */

/** Opaque handle to an editable layer. */
export interface LayerRef {
  readonly id: string;
}

export interface CanvasApi {
  size(): { width: number; height: number };
  dpi(): number;
  requestRedraw(): void;
}

export interface LayersApi {
  active(): LayerRef;
  list(): LayerRef[];
  create(opts?: { name?: string }): LayerRef;
  opacity(layer: LayerRef): number;
  setOpacity(layer: LayerRef, value: number): void;
  blendMode(layer: LayerRef): string;
  setBlendMode(layer: LayerRef, mode: string): void;
}

export interface BitmapApi {
  read(layer: LayerRef): Bitmap;
  write(layer: LayerRef, bitmap: Bitmap): void;
  /** Allocate a zeroed RGBA bitmap. `depth` defaults to 8 (a `Uint8ClampedArray`). */
  alloc(width: number, height: number, depth?: BitDepth): Bitmap;
}

export interface SelectionApi {
  /** Current selection mask, or `null` when nothing is selected. */
  mask(): Bitmap | null;
  set(mask: Bitmap): void;
  clear(): void;
}

export interface ColorApi {
  active(): RGBA;
  setActive(color: RGBA): void;
  palette(): RGBA[];
}

export interface ParamsApi {
  /** Read a control value by key. */
  value<T = unknown>(key: string): T;
  number(key: string): number;
  bool(key: string): boolean;
  string(key: string): string;
  color(key: string): RGBA;
}

export interface AssetsApi {
  /** Read a file bundled in this extension's own package. */
  read(path: string): Uint8Array;
}

/**
 * The host's playback clock — read-only. Granted by the `time` capability, present on a **temporal**
 * host (video / motion). It lets an extension animate: the same filter yields different output at
 * different points on the timeline. See `spec/capability-model.md` § Temporal.
 */
export interface TimeApi {
  /** The current playhead position, in milliseconds from the clip/composition start. */
  currentMs(): number;
  /** Total duration of the clip/composition, in milliseconds. */
  durationMs(): number;
  /** Frames per second of the host timeline. */
  fps(): number;
  /** The current frame index (`round(currentMs / 1000 * fps)`), for frame-exact effects. */
  frameIndex(): number;
}

/**
 * A block of PCM audio crossing the boundary. Samples are **32-bit float in `[-1, 1]`**, **interleaved**
 * by channel (`L R L R …` for stereo), so `samples.length === frames * channels`. See the
 * audio-buffer ABI in `spec/capability-model.md`.
 */
export interface AudioBuffer {
  samples: Float32Array;
  /** Samples per second per channel, e.g. 48000. */
  sampleRate: number;
  /** Channel count (1 = mono, 2 = stereo, …). */
  channels: number;
}

/** Read and write the current audio block. Granted by the `audio` capability. */
export interface AudioApi {
  read(): AudioBuffer;
  write(buffer: AudioBuffer): void;
}

/**
 * The host functions available to a running extension. **Only the sub-APIs whose
 * capability was declared and granted exist at runtime** — the runtime builds this
 * table from the grant set, so touching an ungranted capability is unreachable, not
 * merely an error.
 */
export interface Host {
  canvas: CanvasApi;
  layers: LayersApi;
  bitmap: BitmapApi;
  selection: SelectionApi;
  color: ColorApi;
  params: ParamsApi;
  assets: AssetsApi;
  /** The playback clock — present only with the `time` capability (temporal hosts). */
  time: TimeApi;
  /** The audio block — present only with the `audio` capability. */
  audio: AudioApi;
}

/* ───────────────────── Contribution entry points ───────────────────── */

export interface FilterContext extends Host {
  /** The layer the filter was invoked on. */
  target: LayerRef;
}

export interface ToolContext extends Host {
}

export interface CommandContext extends Host {
}

/**
 * A transition runs over **two** input frames and writes a blended result. `from` and `to` are the
 * outgoing/incoming frames; `progress` sweeps `0 → 1`; the result is written to `target` (via
 * `bitmap.write`). A temporal host also grants `time` so a transition can read the clock.
 */
export interface TransitionContext extends Host {
  /** The outgoing frame (progress 0). */
  from: Bitmap;
  /** The incoming frame (progress 1). */
  to: Bitmap;
  /** Blend position, `0 → 1`. */
  progress: number;
  /** The layer the blended result is written to. */
  target: LayerRef;
}

export type FilterFn = (ctx: FilterContext) => void | Promise<void>;
export type ToolFn = (ctx: ToolContext) => void | Promise<void>;
export type CommandFn = (ctx: CommandContext) => void | Promise<void>;
export type TransitionFn = (ctx: TransitionContext) => void | Promise<void>;

const KIND: unique symbol = Symbol.for("azphalt.contribution");

export type Contribution<F> = F & {
  readonly [KIND]: "filter" | "tool" | "command" | "transition";
};

/**
 * Declare a filter. Export the result under the name your manifest's
 * `contributes.filters[].entry` points at:
 *
 * ```ts
 * import { defineFilter } from "@azphalt/azdk";
 * export const applyHalftone = defineFilter((ctx) => {
 * const cell = ctx.params.number("cellSize");
 * const bmp = ctx.bitmap.read(ctx.target);
 * // …mutate bmp.data (RGBA8, straight alpha)…
 * ctx.bitmap.write(ctx.target, bmp);
 * });
 * ```
 */
export function defineFilter(fn: FilterFn): Contribution<FilterFn> {
  return Object.assign(fn, { [KIND]: "filter" as const });
}

export function defineTool(fn: ToolFn): Contribution<ToolFn> {
  return Object.assign(fn, { [KIND]: "tool" as const });
}

export function defineCommand(fn: CommandFn): Contribution<CommandFn> {
  return Object.assign(fn, { [KIND]: "command" as const });
}

/** Declare a transition (two input frames → one blended output). Branded `"transition"`. */
export function defineTransition(fn: TransitionFn): Contribution<TransitionFn> {
  return Object.assign(fn, { [KIND]: "transition" as const });
}

/* ───────────────────── Repository API ───────────────────── */

/** A registry signing key advertised in the `.well-known` index for trust-store bootstrap. */
export interface RegistrySigningKey {
  /** Base64 SPKI (DER) Ed25519 public key — the cryptographic identity. */
  publicKey: string;
  /** Optional key id, echoed by counter-signatures / entitlement tokens the key issues. */
  keyId?: string;
  /** Optional human label. */
  label?: string;
}

export interface RepositoryIndex {
  name: string;
  version: string;
  description?: string;
  auth?: {
    type: string;
    url: string;
  };
  /**
   * The registry's Ed25519 signing public key(s). A host adds these to its trust store on first
   * contact, so it trusts the registry **once** and transitively trusts every author the registry
   * counter-signs — and can verify the registry's buy-once entitlement tokens offline. See
   * `spec/repository-api.md` § Trust bootstrap.
   */
  signingKeys?: RegistrySigningKey[];
  /**
   * The `assets[].type`s this repository serves (a subset of the SDK `AssetType` union). Advertised
   * so a host can tell up front whether the catalog carries anything it can consume — the discovery
   * analog of the `GET /packages?types=` filter. Absent = unspecified (the host must query to learn).
   * See `spec/repository-api.md` § Supported types and profiles.
   */
  supportedTypes?: AssetType[];
  /**
   * The conformance **host profiles** this repository's catalog targets (e.g. `["image"]`,
   * `["video-audio"]`) — the same vocabulary a host declares via `@azphalt/conformance`. A host reads
   * it to check the registry is worth talking to before browsing (`#27` item 5 / item 7).
   */
  profiles?: string[];
}

/**
 * A coarse media domain a package operates in, so a host filters browse/search to what it can run
 * (a video/audio host hides paint-only extensions). Derived from a package's asset types +
 * capabilities — see `spec/repository-api.md` § Media domains.
 */
export type MediaDomain = "image" | "video" | "audio" | "3d" | "model" | "font";

export interface PackageSummary {
  id: string;
  name: string;
  /**
   * Single-language fallback description (see `spec/repository-api.md` § Localized strings — the
   * spec calls this "always present" on both summary and detail). A package MAY additionally carry
   * {@link descriptionLocalized}.
   */
  description?: string;
  author?: string;
  version: string;
  /**
   * The package {@link Kind}. Lets a host tell an `asset` / `code` / `app` package apart directly from
   * the browse list — e.g. to surface only `kind:"app"` **companions** when filtering an app-scoped
   * catalog to the `companion` profile — without a per-package detail round-trip. See
   * `spec/repository-api.md` § App scoping and `companion-app.md`.
   */
  kind?: Kind;
  types: string[];
  priceStatus?: "free" | "paid";
  /**
   * The developer's content-maturity self-attestation (see {@link ContentMaturity}). Absent ⇒
   * `general`; `mature` tells a gallery to gate the card behind an age confirmation.
   */
  maturity?: ContentMaturity;
  /**
   * Host apps this package is scoped to (reverse-DNS ids). Empty/absent = global (shown to every
   * app). A repository filters browse/search by the requesting app's id — see `spec/repository-api.md`
   * § App scoping.
   */
  targetApps?: string[];
  /**
   * On a `kind:"app"` summary only: the **reduced** `app` block — `roles`, `hostId`, `platforms`, and
   * deliberately **not** `handoffs` (`spec/repository-api.md` § The `app` summary).
   *
   * These three answer "what is this app and where do I get it", which is what a browse list needs,
   * and are what makes a **host directory** one request rather than one request plus a detail fetch
   * per listing (`spec/web-handoff.md` § Host directory). `handoffs` answers "how do I call it" — it
   * only matters once a host is about to, and it belongs in the detail.
   *
   * A repository MUST resolve the `["companion"]` default before serving, so `roles` here is always
   * explicit and a reader never has to know the rule.
   */
  app?: AppSummary;

  /**
   * On a `kind:"font"` summary only: the **reduced** `font` block — family, designer, whether it is
   * variable, its axis tags, face count, scripts and a specimen line (`spec/font.md`). The file list
   * stays in the detail. This is what lets a browse grid set each card in its own family's metadata
   * without a detail fetch per listing.
   */
  font?: FontSummary;

  /* Discovery / ranking metadata — a gallery ranks and previews on these without a download. */
  /** Total served downloads across all versions. */
  downloads?: number;
  /**
   * Reported installs and uninstalls (`spec/state-reporting.md` § 4). Absent unless the repository
   * keeps install statistics — absent and zero are different facts, so do not default these to 0.
   *
   * `installs - uninstalls` is a net figure and **not** "active installs": the protocol carries no
   * device identity and so cannot measure a live gauge. § 4.3 of that spec forbids presenting one as
   * the other, and a client that renders "N active installs" from these is the party doing so.
   */
  installs?: number;
  uninstalls?: number;
  /** Average user rating 0–5, if the repository tracks ratings (absent when untracked). */
  rating?: number;
  /** Number of ratings behind `rating` (0 when none / untracked). */
  ratingCount?: number;
  /** Latest-publish instant (ISO-8601), for a `recent` sort. */
  updatedAt?: string;
  /** Size of the latest version's `.azp` container, in bytes. */
  byteSize?: number;
  /** Coarse media domains this package touches (image / video / audio / 3d / model / font). */
  mediaDomains?: MediaDomain[];
  /** A static preview for the store card (no download / execute needed). */
  preview?: PreviewRef;
  /**
   * Localized `name` / `description` (BCP-47 tag → string); a host picks by locale and falls back to
   * the flat `name` / `description`. See `spec/repository-api.md` § Localized strings.
   */
  nameLocalized?: Record<string, string>;
  descriptionLocalized?: Record<string, string>;
  /**
   * The newest installable version's semver — an explicit "update to this" pointer so a host doesn't
   * re-derive version precedence from history. In a summary it equals `version`; a repository MAY also
   * surface it on the package-detail object alongside the full `versions[]`.
   */
  latest?: string;
}

export interface PackageSearchResponse {
  packages: PackageSummary[];
  total: number;
  page: number;
  pages: number;
}

/**
 * The normative error body for any non-2xx Repository API response — a machine-checkable `code` plus
 * a human-readable `message`. See `spec/repository-api.md` § Error responses.
 */
export type RepositoryErrorCode =
  | "bad_request"
  | "unauthorized"
  | "payment_required"
  | "forbidden"
  | "not_found"
  | "method_not_allowed"
  | "conflict"
  | "payload_too_large"
  | "rate_limited"
  | "server_error"
  | "not_implemented"
  | "bad_gateway"
  | "unavailable";

export interface RepositoryErrorResponse {
  error: {
    code: RepositoryErrorCode;
    message: string;
    /** Optional machine-readable specifics (e.g. the verification errors behind a rejected publish). */
    details?: string[];
  };
}

/** One installed package a host asks the registry to check for updates (`POST /updates`). */
export interface InstalledPackageRef {
  id: string;
  /** The semver the host currently has installed. */
  version: string;
}

/** `POST /updates` request body — the host's installed library. */
export type UpdateCheckRequest = InstalledPackageRef[];

/** `POST /updates` response — only the ids with a strictly newer installable version. */
export interface UpdateCheckResponse {
  updates: Array<{ id: string; latest: string }>;
}
