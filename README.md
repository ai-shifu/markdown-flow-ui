# MarkdownFlow UI Component Library

**React component library for rendering interactive [MarkdownFlow](https://markdownflow.ai) documents with typewriter effects, real-time streaming, and advanced Mermaid diagram support.**

[MarkdownFlow](https://markdownflow.ai) (also known as MDFlow or markdown-flow) extends standard Markdown with AI to create personalized, interactive pages. Its tagline is **"Write Once, Deliver Personally"**.

<div align="center">

[![npm version](https://badge.fury.io/js/markdown-flow-ui.svg)](https://badge.fury.io/js/markdown-flow-ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Storybook](https://img.shields.io/badge/Storybook-Enabled-ff69b4.svg)](https://storybook.js.org/)

English | [Simplified Chinese](README_ZH-CN.md)

</div>

## 🚀 Quick Start

### Install

```bash
npm install markdown-flow-ui
# or
yarn add markdown-flow-ui
# or
pnpm add markdown-flow-ui
```

### Basic Usage

```tsx
import { MarkdownFlow } from "markdown-flow-ui";

function App() {
  return (
    <MarkdownFlow
      initialContentList={[
        {
          content:
            "# Hello World\n\nThis is **MarkdownFlow** with typewriter effect!",
        },
      ]}
      enableTypewriter={true}
      typingSpeed={30}
    />
  );
}
```

With the typewriter enabled, prose follows the configured typing pace. Received
HTML waits until the preceding prose has finished typing, then renders each
received snapshot immediately, including unfinished fragments. HTML does not consume
the typing budget. Tag-like text such as `<div`
remains ordinary Markdown until a tag-name boundary (whitespace, `/`, or `>`) is
received.

Streaming detection recognizes the backend MarkdownFlow block roots, including
`figure`, `table`, `canvas`, `video`, `header`, `nav`, and `details`. HTML-looking
text inside Markdown code, math, comments, image alt text, link destinations/titles,
reference definitions, or another tag's attributes stays inert. Unfinished link metadata
also stays literal while streaming; invalid links do not hide subsequent HTML.
Quoted and nested list code fences remain code even directly after closed HTML.
Detection and presentation are separate: `pre`, `details`, `summary`,
`aside`, `blockquote`, `ul`, `ol`, `dl`, and `table` keep their native Markdown
styles and language/direction attributes while bypassing typing. Widget roots
retain the sandbox; native presentation blocks with embedded script, style, or
other document resources also use the sandbox (native video frames are exempt).
In content mode, sandbox blocks reserve their measured content height instead
of a minimum 16:9 slide. The iframe retains a separate layout viewport of at
least 16:9 so authored `vh` and `vmin` sizes stay stable; unused viewport space
is clipped by the top-aligned content container. Content growth, collapse,
image loads and width changes trigger remeasurement. When shown, the fullscreen
control reserves its actual height so it remains accessible on very short blocks.
Full-screen minimum heights (`min-height:100vh`, `100dvh`, `100svh`, or `100lvh`)
on inline-styled content shells and their single-child wrapper chains are relaxed
so compact cards do not reserve a blank screen. Authored margins, padding, pixel
minimums, explicit heights (including `height:100vh`) and viewport-relative fonts
remain intact. Nested layout branches are not rewritten.
Blackboard sizing and sandbox permissions are unchanged.
Detection scans absolute source offsets without reparsing every remaining
suffix. Native videos use the complete received Markdown structure; typing only
changes text visibility, preserving video frames across earlier headings, lists,
quotes, reference links, and subsequent HTML updates. Stable runs apply the
same HTML indentation and newline normalization as the ordinary renderer, with
positions mapped back to the original source for typing and callbacks.
Each received snapshot determines the Markdown structure. Later source that
changes its grammar, such as adding a previously missing reference definition,
can change that structure; typing an already received snapshot preserves it.

### HTML sandbox visuals

Add icons, hand-drawn emphasis and animated SVG strokes to a sandboxed
HTML block. The renderer bundles these assets locally for both content and
blackboard modes. Keep the meaning in the text so it survives without scripts.

```html
<div>
  <i data-lucide="brain"></i> Predict the
  <span data-mf-mark="underline">next token</span>
  <svg viewBox="0 0 100 12" width="100%" aria-hidden="true">
    <path data-mf-draw d="M2 6 H98" fill="none" stroke="currentColor" />
  </svg>
</div>
```

Use an empty tag such as `<i data-lucide="cloud-rain"></i>` with a visible
label. The first empty placeholder loads the full [Lucide catalog](https://lucide.dev/icons/)
from the local package. All frames on the page share the download. The renderer
fills icons before running lesson scripts and leaves unknown names, nonempty
tags and custom SVGs untouched. Labels remain readable if loading fails.

Use `data-mf-mark="circle"` for a short value or `data-mf-mark="underline"`
for a phrase. Add
`data-mf-draw` to an SVG `<path>` with a solid stroke to trace it once. Dashed
paths retain their original pattern and offset.

Use `data-mf-motion` on the objects that explain the change. The renderer
waits for the frame to come into view and briefly settle. The final layout
is the authored HTML. Reduced motion skips these effects.

| Value      | Apply to                           | Motion                                          |
| ---------- | ---------------------------------- | ----------------------------------------------- |
| `compare`  | Parent of two or more panels       | Direct children enter from alternating sides    |
| `sequence` | Row of pieces or steps             | Direct children land in order                   |
| `bar`      | Filled portion of a horizontal bar | Grows from the start edge to its authored width |
| `pop`      | A new inline-block or block item   | Rises and settles into place                    |

```html
<div data-mf-motion="sequence" style="display:flex; gap:1em">
  <span>Read</span>
  <span>Compare</span>
  <span>Choose</span>
</div>
```

For an interactive update, insert a new marked fill or item at each step.
Leave the controls and stationary labels outside the group. Keep the final
state in the HTML so it remains readable if animation is unavailable.

For custom effects, the iframe provides `RoughNotation` and `gsap` with
DrawSVGPlugin, MotionPathPlugin and MorphSVGPlugin registered. Respect
`prefers-reduced-motion` in custom scripts.

### Interactive Elements

Variable names are opaque Unicode text. Both ends are trimmed using the same
Unicode whitespace set as Python; internal spaces, punctuation, emoji, and single
braces are preserved. The trimmed name must be non-empty and contain no control
characters, line separators, or literal `}}`. The first literal `}}` closes the
marker. Quotes and backslashes remain part of the name.

Use padded markers such as `{{ Which [path] | level//hint...? }}` or
`{{ name} }}`. A leading `{{name}}` inside `?[...]` binds the answer; outside
interactions it remains a variable reference. Binding markers stay atomic, so
`?[{{ Which [path] | level//hint...? }} Yes | No]` stores the answer under that
exact name. Write the question text separately when it should be displayed.
Existing names and compact markers such as `{{user_name}}` continue to work.

```tsx
import { MarkdownFlow } from "markdown-flow-ui";

function InteractiveExample() {
  const content = `
Choose your language: ?[{{lang}} English | French | Spanish]

Your name: ?[{{name}}...Enter your name]

?[Continue | Cancel]
`;

  return (
    <MarkdownFlow
      initialContentList={[{ content }]}
      onSend={(params) => {
        console.log("User interaction:", params);
        // Handle button clicks and input submissions
      }}
    />
  );
}
```

## Image input

`MarkdownFlowInput`, `ContentRender`, `MarkdownFlow` and `Slide` accept an opt-in
`showImageInput` flag. It defaults to `false`, so existing hosts do not acquire an
upload entry. Text-bearing interactions use the same send/confirm control for
text, images, or both; choice-only controls retain their existing behavior.

The host supplies controlled upload state through `imageInput`. It owns file
validation, authentication, storage, upload errors and resetting images after an
accepted submission. The library never makes an upload request itself.

```tsx
import {
  ContentRender,
  type ImageInputOptions,
} from "markdown-flow-ui/renderer";

// These values and callbacks come from the host's upload state.
const imageInput: ImageInputOptions = {
  images: uploadedImageUrls,
  uploading: uploadingImages,
  onSelect: uploadSelectedImages,
  onRemove: removeImage,
  accept: "image/jpeg,image/png,image/webp",
  maxImages: 4,
};

<ContentRender
  content="?[...Ask about an image]"
  showImageInput={allowImages}
  imageInput={imageInput}
  onSend={submitAnswer}
/>;
```

`OnSendContentParams.images` is an optional array of canonical image URLs; text
and selected values remain in their existing fields. Direct `MarkdownFlowInput`
hosts keep the existing zero-argument `onSend` callback and read their controlled
image state. Uploads disable sending and attachment changes while allowing text
composition. `imageInput.disabled` locks attachment changes independently of
text editing. `resolvePreviewUrl` can resolve display URLs independently of the
submitted URLs. `maxImages` disables the picker at the limit; the host still
validates each selected batch.

When image input is enabled, a structured `userInput` containing `images`
restores thumbnails without putting
JSON into the text field. Readonly inputs retain previews and hide picker/removal
controls. For a `MarkdownFlow` list, use per-item `imageInput` state for history;
the flow-level state is applied only to unfinished items.

## 📖 Documentation

Existing percent-prefixed bindings remain accepted during the transition.
Use the standard `?[{{name}} ...]` form for new content.

For detailed API documentation, examples, and advanced usage, see:

**[📋 API Reference](API_REFERENCE.md)** - Complete API documentation with examples

## 🧩 Advanced Examples

### Custom Render Bar

```tsx
const CustomBar: CustomRenderBarProps = ({ displayContent, onSend }) => {
  return (
    <div className="flex gap-2 mt-4">
      <button
        onClick={() => onSend({ buttonText: "Regenerate" })}
        className="px-4 py-2 bg-blue-500 text-white rounded"
      >
        Regenerate
      </button>
      <button
        onClick={() => navigator.clipboard.writeText(displayContent)}
        className="px-4 py-2 bg-gray-500 text-white rounded"
      >
        Copy
      </button>
    </div>
  );
};

<MarkdownFlow customRenderBar={CustomBar} initialContentList={messages} />;
```

## Mermaid compatibility

Mermaid diagrams use version 12.3.0 with its native layout and appearance
defaults. Flowcharts, class diagrams and state diagrams use the new ELK layout
and `redux-color` / `neo` appearance; other diagram types keep their own native
defaults. Common legacy syntax, including `graph`, `classDiagram`,
`classDiagram-v2`, `stateDiagram` and `stateDiagram-v2`, remains supported.
Existing diagrams can change layout, size and colors; compare real course
content when upgrading.

Mermaid 12.3 rejects `[`, `]`, `(`, `)`, `{`, `}` and `|` in explicit flowchart
edge IDs. Rename edge IDs containing these characters when upgrading.

Mermaid 12 ignores the legacy `defaultRenderer` setting. Diagrams that select a
renderer through that setting should use the top-level `layout` option instead.
To opt an individual diagram into the previous default layout and appearance,
set all three options in its frontmatter:

```mermaid
---
config:
  layout: dagre
  theme: default
  look: classic
---
flowchart LR
  Learn --> Practice
```

Mermaid 12 targets ES2024 and Safari 17.4 or newer. Hosts supporting older
browsers must provide appropriate transpilation or polyfills and verify their
browser matrix.

## Development verification

Use the Node.js version pinned in `.nvmrc` for development and CI.
Run `npm test` for unit tests and `npm run test:package` for distribution checks.
The package check rebuilds the library before testing both exported stylesheets,
scroll-control visibility and accessibility rules, and bundled math fonts.
Run `npm run build-storybook` to build the static site in `storybook-static/`.
CI runs these commands alongside the Storybook browser tests.

## 🌐 MarkdownFlow Ecosystem

markdown-flow-ui is part of the MarkdownFlow ecosystem for creating personalized, AI-driven interactive documents:

- **[markdown-flow](https://github.com/ai-shifu/markdown-flow)** - The main repository containing homepage, documentation, and interactive playground
- **[markdown-flow-agent-py](https://github.com/ai-shifu/markdown-flow-agent-py)** - Python agent for transforming MarkdownFlow documents into personalized content
- **[markdown-it-flow](https://github.com/ai-shifu/markdown-it-flow)** - markdown-it plugin to parse and render MarkdownFlow syntax
- **[remark-flow](https://github.com/ai-shifu/remark-flow)** - Remark plugin to parse and process MarkdownFlow syntax in React applications

## 💖 Sponsors

<div align="center">
  <a href="https://ai-shifu.com">
    <img src="https://raw.githubusercontent.com/ai-shifu/ai-shifu/main/assets/logo_en.png" alt="AI-Shifu" width="150" />
  </a>
  <p><strong><a href="https://ai-shifu.com">AI-Shifu.com</a></strong></p>
  <p>AI-powered personalized learning platform</p>
</div>

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.
See [third-party notices](THIRD_PARTY_NOTICES.txt) for the bundled sandbox visuals.

## 🙏 Acknowledgments

- [React Markdown](https://github.com/remarkjs/react-markdown) for markdown processing
- [Mermaid](https://mermaid.js.org/) for diagram rendering
- [Highlight.js](https://highlightjs.org/) for syntax highlighting
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Radix UI](https://www.radix-ui.com/) for accessible components

## 📞 Support

- 📖 [Documentation](https://github.com/ai-shifu/markdown-flow-ui#readme)
- 🐛 [Issue Tracker](https://github.com/ai-shifu/markdown-flow-ui/issues)
- 💬 [Discussions](https://github.com/ai-shifu/markdown-flow-ui/discussions)
