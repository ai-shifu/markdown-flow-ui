# Changelog

## 0.3.19 - Unreleased

### Added

- Input actions can read and restore a text selection without opening the
  on-screen keyboard. They can also detect changes to the draft, choices or
  attachments and cancel pending edits without inspecting the input's HTML.

## 0.3.18 - 2027-01-01

### Added

- Allow hosts to add editing actions to text inputs in lessons and slides.
  Learners can insert text at the caret or replace a selection, review the
  draft and submit it themselves. Late results are discarded when the
  draft or question changes.

### Security

- Update development dependencies and both lockfiles to resolve npm and
  pnpm audit findings.

## 0.3.17 - 2026-12-29

### Added

- Use the full local Lucide catalog in HTML screens. The first empty icon
  placeholder loads the catalog once for all screens on the page. Existing
  icon names and inline SVGs continue to work.

## 0.3.16 - 2026-12-24

### Added

- Add local Lucide icons, hand-drawn highlights and SVG path tracing to HTML
  lessons. Authors can animate comparisons, sequences, bars and new items
  with HTML attributes. These effects respect reduced motion preferences.
- Start animations when diagrams come into view and stop them when the
  lesson screen changes. Keep text and native links available while lesson
  scripts load.

## 0.3.15 - 2026-12-24

### Fixed

- Prevent malformed Unicode in embedded HTML from interrupting Markdown
  rendering in both ESM and CommonJS builds.

### Security

- Update the bundled HTML parser to parse5 8.1.1 and Mermaid's dependencies
  to DOMPurify 3.5.1 and es-toolkit 1.53.1.
- Update Vite to 7.3.8 and refresh development dependencies to address
  security advisories. Development and CI now use Node.js 22.23.5.

## 0.3.14 - 2026-11-27

### Added

- Add a wrap button beside the copy button in code blocks so readers can wrap
  long lines instead of scrolling sideways. The choice applies to every code
  block and is remembered in the browser. Hosts can read and set it through the
  renderer entry, and can be notified when a reader presses the button.

## 0.3.13 - 2026-11-26

### Fixed

- Align the upload and send buttons with the text in MarkdownFlow inputs. The
  buttons stay aligned with the last line when the input grows.

### Changed

- Update the development dependency Next.js to 15.5.29.

## 0.3.12 - 2026-11-11

### Added

- Let hosts enable image selection, previews, and removal inside the input.
  Submit text and images together through the existing send control.
- Restore image attachments in lesson interactions and slide overlays.

## 0.3.11 - 2026-11-09

### Added

- Use Up and Down to turn slides. Focused scrollable content and the surrounding
  page can scroll first, with page turns available at the scroll boundary.

### Fixed

- Keep the interaction panel's drag handle clear of the question text.
- Shorten the Chinese slide loading message.

## 0.3.10 - 2026-11-06

### Fixed

- Restore the 0.3.8 HTML loading card, rendering, and script execution
  behavior. Keep the card and click blocking active until pending HTML has
  rendered and updates have stopped for 400 ms.
- Restore support for custom style and script loading messages.
- Use a single default slide generation message throughout HTML loading.

## 0.3.9 - 2026-11-06

### Fixed

- Keep streamed HTML visible while styles and scripts arrive. The empty HTML
  sandbox and Slide audio buffering still show their loading indicators.
- Continue displaying content after the first complete image during streaming.
  When appending to HTML that contains an image, defer complete scripts until
  the stream pauses. Complete scripts in the initial HTML can run before later
  content arrives.

### Compatibility

- Remove the unused `sandboxStyleLoadingText` and `sandboxScriptLoadingText`
  props from `ContentRender`, and `styleLoadingText` and `scriptLoadingText`
  from `IframeSandboxProps` and `SandboxAppProps`. Remove these props from
  existing calls when upgrading.

## 0.3.8 - 2026-11-04

### Fixed

- Keep Mermaid labels within their measured bounds by excluding diagram label
  paragraphs from Markdown paragraph spacing.

### Changed

- Upgrade Mermaid to 12.3.0 and use its native diagram layouts and appearance,
  while preserving common legacy syntax and explicit per-diagram styling.
- Use Mermaid's upstream guarded YAML parser and remove the local parser
  replacement and runtime js-yaml dependency.
- Expand packaged-module and browser coverage for diagram compatibility,
  YAML limits and English, Chinese and multi-paragraph labels.

### Compatibility

- Mermaid 12 can change diagram layout, size and colors, requires Safari 17.4
  or later, and replaces the deprecated `defaultRenderer` setting with `layout`.
  See the README migration notes for supported edge IDs and diagram options.

## 0.3.7 - 2026-11-01

### Fixed

- Highlight standard named interactions such as `?[{{name}}...]` in the editor
  across single-select, multi-select, text-input and mixed modes, while retaining
  compatibility with percent-prefixed bindings.

### Changed

- Update Radix UI, KaTeX, i18next and Lucide dependencies while preserving
  existing component interfaces.
- Upgrade affected tooling dependencies, use the official npm download registry
  and strengthen dependency audits for both npm and pnpm lockfiles.

## 0.3.6 - 2026-10-30

### Added

- Accept the full placeholder with Tab in empty MarkdownFlow interaction inputs,
  preserving focus, editing, explicit submission and selected choices.
- Add optional text-free completion observers to renderer, flow and slide
  components, and opt-in completion for standalone MarkdownFlowInput hosts.
- Cover keyboard guards, observer failures, packaged application integration
  and browser focus navigation with regression tests and interactive examples.

## 0.3.5 - 2026-10-29

### Fixed

- Prevent encoded whitespace in fenced code languages from injecting additional
  CSS classes into rendered Markdown, while preserving normal highlighting.
- Remove vulnerable dependency resolutions from both npm and pnpm lockfiles,
  including obsolete preview mockers and the unused deepmerge dependency chain.

### Changed

- Upgrade the bundled remark-flow parser to 1.4.3, preserving standard and legacy
  interaction bindings, stored answers, and literal Markdown boundaries.
- Upgrade Storybook to 10.6.5 and Vitest to 4.1.12 with the Playwright browser
  provider, and constrain the PostCSS and TOML parsers to patched versions.
- Validate and audit both dependency lockfiles in CI, and verify packaged ESM
  and CommonJS rendering against code-language class injection.

## 0.3.4 - 2026-10-29

### Fixed

- Include remark-flow 1.4.2 in the published renderer and editor bundles so
  `?[{{name}} ...]` binds answers using the standard interaction syntax.
- Generate standard bindings from the editor toolbar and use them consistently
  in documentation and examples, while retaining legacy content compatibility.
- Verify both packaged module formats submit named answers and preserve stored
  values when interactions are replayed.

## 0.3.3 - 2026-10-26

### Fixed

- Keep remark-flow helpers bound in published ESM and CommonJS editor bundles,
  so consumers can load the editor and update Markdown content reliably.
- Use KaTeX 0.18.2 consistently for mathematical markup and styles, including
  the patched handling of inherited trust settings.

### Changed

- Require the patched Next.js 15.5.28 peer version and pin Sharp 0.35.5 for
  development installs with both npm and pnpm.
- Update Vite, Storybook and Vitest to patched versions, and keep browser gesture
  tests consistent with native pointer and orientation event timing.
- Remove the unused Rollup CommonJS and Terser plugins and the daisyUI development
  dependency while keeping the bundled blackboard styles unchanged.

## 0.3.2 - 2026-10-25

### Changed

- Simplify the editor by removing variable toolbar actions, the variable slash
  command, and the variable selection and creation panel.
- Show variable references and assignment markers as editable source in QuickEdit
  instead of interactive labels. Keep the existing variable-list props accepted
  for compatibility.
- Refresh dialog, popover, and slot dependencies alongside the development
  toolchain.

### Fixed

- Keep image- and video-like text inside variable names editable while preserving
  ordinary media placeholders and their settings.
- Refresh media placeholders when edits to variable delimiters on another line
  change whether the media belongs to a variable name.

## 0.3.1 - 2026-10-25

### Fixed

- Ship Mermaid 11.16.1 with js-yaml 4.3.2 for both module formats and lazy
  diagrams, so consumers no longer need aliases for embedded parser files.
- Use the same patched YAML parser in Storybook previews, browser tests and
  static builds while preserving diagram syntax and renderer APIs.
- Keep Chinese diagram labels visible after a zoomed mount and preserve XY tick
  labels in centered and narrow layouts.
- Retain valid XY diagrams when optional font geometry measurement is unavailable.

## 0.3.0 - 2026-10-24

### Added

- Use complete questions and other Unicode text as memory keys, preserving
  internal spaces, punctuation, emoji, and single braces after boundary trimming.

### Fixed

- Use the stable remark-flow 1.4.1 parser so link titles containing variable-like
  examples preserve following headings and answer controls with newer parsers.
- Share variable rules across rendering, editing, validation, suggestions, and
  answer replay while preserving existing compact markers.
- Keep markup and interaction delimiters inside variable names opaque, and keep
  incomplete code or HTML examples from hiding later real controls.
- Preserve literal code boundaries across blank paragraphs and fences, and use
  padded markers when inserting names that end with a single closing brace.

## 0.2.34 - 2026-10-11

### Fixed

- Fit ordinary sandbox blocks to their content instead of reserving a minimum
  16:9 slide, removing excess blank space below compact lesson cards.
- Preserve a separate iframe layout viewport for viewport-relative sizes and
  fixed-position controls, while following content growth, collapse and image
  loads without rebuilding the iframe.
- Keep authored spacing, blackboard sizing and sandbox permissions unchanged.
- Reserve the visible fullscreen control's measured height on very short blocks.

## 0.2.32 - 2026-10-10

### Fixed

- Reveal sandbox HTML, native HTML, and video frames only after preceding prose
  has finished typing, while keeping HTML updates progressive and unpaced.
- Report displayed source progress accurately and keep waiting HTML out of
  custom render bars until it is reached.
- Preserve displayed iframe instances and native Markdown structure as later
  prose types and additional HTML arrives.

## 0.2.31 - 2026-10-09

### Fixed

- Keep self-closing HTML and video frames visible during streaming, preserve
  literal less-than signs and ambiguous tag prefixes, and isolate HTML after
  unmatched backticks.
- Preserve custom render bars for native videos and pending video headers.
- Keep quoted, nested, and unfinished Markdown code examples out of HTML and SVG
  rendering.
- Reuse bounded Markdown code ranges and skip unused parsing while typing.
- Preserve legacy quoted HTML payloads and their Markdown diagram boundaries.
- Preserve quoted and nested Markdown context around immediate native videos.
- Preserve headings, emphasis, and links around immediate native videos.
- Mount received videos inside GFM tables immediately while preserving table
  structure and inert code examples.
- Keep iframe examples inside inline and block math inert during video detection.
- Recognize the backend's complete HTML block-root set and keep HTML-looking
  comment and attribute contents inert during progressive rendering.
- Preserve native code blocks, alerts, details, lists, and tables while making
  their received HTML visible immediately; keep embedded widget resources in
  the sandbox.
- Preserve HTML indentation normalization and original source budgets in stable
  Markdown runs.
- Keep HTML and SVG examples in link metadata literal, including unfinished
  titles, without hiding real markup after invalid links.
- Keep image alt text literal during typing and streaming, including reference
  images whose definitions arrive later, while preserving final alt values.
- Preserve quoted and nested list code fences immediately after closed HTML
  blocks, including unfinished fences and container exits.
- Reveal thematic breaks, line breaks, and task checkboxes at their own prose
  source boundaries.
- Reveal ordinary Markdown containers when typing reaches their source start,
  while keeping received HTML and video ancestors immediately visible.
- Scan received snapshots once without recursively parsing Markdown suffixes.
- Preserve the complete received Markdown tree while typing around native
  videos, including preceding sibling containers, reference definitions, escaped
  characters, and entities.

## 0.2.30 - 2026-10-09

### Fixed

- Render received sandbox HTML progressively without applying the prose
  typewriter delay, while preserving typing order and stable iframe instances.

## 0.2.24 - 2026-09-04

### Added

- Added a configurable `sendShortcut` policy to `MarkdownFlowInput` so host
  applications can use Enter to send on desktop and preserve mobile newlines.

### Fixed

- Kept the legacy `markdown-flow-ui/dist/markdown-flow-ui.css` import path as
  a physical package file for existing applications.

## 0.2.15 - 2026-08-27

### Added

- Added Arabic and Thai localizations across the markdown renderer, editor, and slide player.
- Added right-to-left layout support for Arabic interfaces.

### Fixed

- Improved rendering, interaction, and localization coverage for markdown content and slide playback.

## 0.2.7 - 2026-07-28

### Fixed

- Kept slide interaction inputs focused across parent re-renders, callback updates, equivalent default-value arrays, mobile keyboard viewport resizes, and duplicate orientation events.
