# AGENTS.md

This file provides guidance to all Coding Agents such as Claude Code (claude.ai/code), Codex when working with code in this repository.

## Quick Start

### Most Common Tasks

| Task                     | Command                                | Location       |
| ------------------------ | -------------------------------------- | -------------- |
| Start development server | `npm run dev`                          | Root directory |
| Build library            | `npm run build`                        | Root directory |
| Run Storybook            | `npm run storybook`                    | Root directory |
| Run tests                | `npm test`                             | Root directory |
| Run linting              | `npm run lint`                         | Root directory |
| Format code              | `npm run format`                       | Root directory |
| Check code quality       | `npm run lint && npm run format:check` | Root directory |

### Essential Files and Directories

```bash
# Core library components
src/components/           # Main UI components
src/lib/                 # Utility functions
src/index.ts            # Main export file

# Documentation and examples
.storybook/             # Storybook configuration
src/**/*.stories.ts     # Component stories
README.md              # Project documentation

# Configuration
package.json           # Dependencies and scripts
tsconfig.json         # TypeScript configuration
eslint.config.mjs     # ESLint configuration
.prettierrc           # Prettier formatting rules
```

## Critical Warnings ⚠️

### MUST DO Before Any Commit

1. **Format before committing (MANDATORY)**: run `npm run format` to auto-format,
   then `npm run lint`. CI runs `prettier --check` on every PR and **fails the PR
   if anything is unformatted** — `npm run format` is the fix. (husky + lint-staged
   also auto-formats changed files on commit, but run `npm run format` before
   opening a PR to catch everything.)
2. **Test your changes**: Run `npm test` and verify Storybook examples work
3. **Build the library**: Run `npm run build` to ensure no build errors
4. **Use English for all code**: Comments, variables, commit messages
5. **Follow the git commit message requirements below**: use the required
   subject, body, and classification rules.
6. **Update Storybook stories**: Add/update stories for new or modified components

### Git Commit Message Requirements

All git commit message requirements live in this section. Other docs and
agent-specific rule files may point here for title, body, and classification
rules, but must not duplicate or redefine them.

- Human-authored and coding-agent-authored commit messages must follow the
  policy below.
- Local hooks and Commitizen config are only baseline quality helpers. This
  project currently has a `pre-commit` hook for lint-staged; do not assume
  hooks enforce the `Changed:` / `Benefit:` body or the classification rules
  below.
- Subject: use English Conventional Commits without scope parentheses, such as
  `type: summary`; do not use `type(scope): summary`. Use a lowercase type and
  imperative mood. Write the summary in plain language that product users can
  understand. When a change affects users, describe the user-visible outcome
  or benefit instead of only naming the internal implementation detail.
- Body: include exactly two sections, `Changed:` and `Benefit:`.
- Classification: use `chore` for repository-maintenance-only instruction or
  generated guidance updates like this file.
- Runtime prompt, template, and system-prompt changes affect product behavior:
  use `feat` when adding capability and `fix` when correcting behavior; do not
  use `docs`.

Example:

```text
chore: import commit message requirements

Changed:
Moved repository commit message requirements into AGENTS.md.

Benefit:
Contributors have one place to check the required commit title and body format.
```

### Common Pitfalls to Avoid

- **Never hardcode user-facing strings** - Use props and make components configurable
- **Don't skip linting/formatting** - Pre-commit hooks will catch these issues
- **Don't commit secrets** - No API keys or sensitive data in code
- **Don't use non-English in code** - English only (except for user-facing content examples)
- **Don't break existing APIs** - Maintain backward compatibility for public interfaces
- **Don't forget TypeScript types** - All public APIs must be properly typed

## Project Overview

markdown-flow-ui is a React UI library for rendering markdown with interactive flow components, typewriter effects, and plugin support. It provides components for creating dynamic, interactive markdown experiences with features like:

- Real-time markdown rendering with syntax highlighting
- Typewriter effect animations
- Interactive flow components with single-select and multi-select support
- Plugin system for custom components
- Server-Sent Events (SSE) support for streaming content
- Mermaid diagram rendering
- Mathematical expressions with KaTeX
- Internationalization (i18n) support for UI components

## Architecture

The project follows a component-based architecture with these main parts:

- **Core Components (`src/components/`)**: Main UI components for markdown rendering
- **Utility Functions (`src/lib/`)**: Helper functions and utilities
- **Plugin System**: Extensible architecture for custom markdown components
- **Storybook Integration**: Documentation and examples for all components

### Main Components

#### ContentRender (`src/components/ContentRender/`)

- **Purpose**: Core markdown rendering component with typewriter effects
- **Key Features**:
  - Markdown-to-HTML conversion with syntax highlighting
  - Typewriter animation support
  - Plugin system for custom components
  - Stream processing capabilities
  - Interactive variable system with single-select and multi-select support
  - Internationalization support for UI elements
- **Key Files**:
  - `ContentRender.tsx`: Main component implementation
  - `useTypewriter.ts`: Typewriter effect logic
  - `plugins/`: Custom component plugins (MermaidChart, CustomVariable)
  - `utils/`: Processing utilities

##### Interactive Variable System

Use `?[{{name}} ...]` as the standard named interaction in documentation,
examples and newly generated content. Keep percent-prefixed bindings only as
transition compatibility; retain compatibility tests and existing content.

The CustomVariable plugin supports various interaction modes:

**Single-Select Mode (using `|` separator):**

```markdown
Choose your role: ?[{{role}}Developer|Designer|Manager]
```

**Multi-Select Mode (using `||` separator):**

```markdown
Select skills: ?[{{skills}}React||Vue||Angular||Node.js]
```

**Mixed Mode (Multi-select + Text Input):**

```markdown
Choose technologies: ?[{{tech}}Frontend||Backend||Mobile||...Other technologies]
```

**Props for Multi-Select Support:**

- `confirmButtonText`: Text for the confirm button (supports i18n)
- `selectedValues`: Array of selected values in callback
- `isMultiSelect`: Automatically detected from syntax

#### MarkdownFlow (`src/components/MarkdownFlow/`)

- **Purpose**: Flow-based markdown rendering with scroll management
- **Key Features**:
  - Scrollable markdown container
  - Auto-scroll to bottom functionality
  - Flow-based content display
- **Key Files**:
  - `MarkdownFlow.tsx`: Main flow component
  - `ScrollableMarkdownFlow.tsx`: Scrollable variant
  - `useScrollToBottom.ts`: Scroll behavior logic

#### MarkdownFlowEditor (`src/components/MarkdownFlowEditor/`)

- **Purpose**: Interactive markdown editor with CodeMirror integration
- **Key Features**:
  - Syntax highlighting for markdown
  - Real-time editing capabilities
  - CodeMirror-based editing experience

#### Playground (`src/components/Playground/`)

- **Purpose**: Interactive playground for testing markdown rendering
- **Key Features**:
  - Live preview of markdown content
  - Component testing interface
  - Markdown information extraction

### Plugin Architecture

The plugin system allows for extensible markdown components:

```typescript
// Example plugin structure
interface MarkdownPlugin {
  component: React.ComponentType<any>;
  matcher: (node: any) => boolean;
  renderer: (node: any, props: any) => React.ReactElement;
}
```

## Development Commands

### Library Development

```bash
# Development server (Next.js for testing)
npm run dev

# Build library for distribution
npm run build

# Build Storybook documentation
npm run build-storybook

# Start Storybook development server
npm run storybook
```

### Code Quality

```bash
# Linting
npm run lint                    # Check for lint errors
npm run lint:fix               # Fix lint errors automatically

# Formatting
npm run format                 # Format all files
npm run format:check          # Check formatting without changing files

# Testing
npm test                       # Run tests (when implemented)
```

### Package Management

```bash
# Install dependencies
npm install

# Prepare package for publishing
npm run prepublishOnly

# The library uses pnpm as package manager, but npm commands work too
pnpm install
pnpm build
```

## Component Development Standards

### Component Structure

Follow this structure for new components:

```typescript
// ComponentName.tsx
import React from 'react';
import { cn } from '@/lib/utils';

export interface ComponentNameProps {
  /** Component description */
  children?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
  /** Other component-specific props */
  variant?: 'default' | 'alternative';
}

export const ComponentName = React.forwardRef<
  HTMLDivElement,
  ComponentNameProps
>(({ children, className, variant = 'default', ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'base-component-classes',
        {
          'variant-classes': variant === 'alternative',
        },
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

ComponentName.displayName = 'ComponentName';
```

### Story Structure

Create Storybook stories for all components:

```typescript
// ComponentName.stories.ts
import type { Meta, StoryObj } from "@storybook/react";
import { ComponentName } from "./ComponentName";

const meta: Meta<typeof ComponentName> = {
  title: "Components/ComponentName",
  component: ComponentName,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: { type: "select" },
      options: ["default", "alternative"],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: "Default component content",
  },
};

export const Alternative: Story = {
  args: {
    variant: "alternative",
    children: "Alternative variant content",
  },
};
```

### TypeScript Standards

- **Export all public interfaces**: Make component props interfaces available
- **Use proper generics**: For reusable components
- **Document props**: Use JSDoc comments for all public props
- **Strict typing**: Avoid `any` types, use proper type definitions

### CSS and Styling

- **Tailwind CSS**: Use Tailwind classes for styling
- **CSS Modules**: Use for component-specific styles when needed
- **Class utility**: Use `cn()` utility for conditional classes
- **Responsive design**: Consider mobile-first approach

### Multi-Select Component Development

When working with multi-select components:

- **Use `||` separator** for multi-select syntax in markdown: `?[{{var}}Option1||Option2]`
- **Provide `confirmButtonText` prop** for internationalization support
- **Handle `selectedValues` array** in callback functions
- **Support mixed mode**: Multi-select + text input combination
- **Consider disabled states**: Disable confirm when no selection
- **Test both modes**: Ensure single-select (`|`) still works correctly

**Example Multi-Select Implementation:**

```typescript
interface MultiSelectProps {
  selectedValues?: string[];
  onSelectedChange?: (values: string[]) => void;
  confirmButtonText?: string;
  isMultiSelect?: boolean;
}
```

## Plugin Development Guidelines

### Creating Custom Plugins

1. **Create plugin component** in `src/components/ContentRender/plugins/`
2. **Define plugin interface** with proper TypeScript types
3. **Implement rendering logic** for markdown AST nodes
4. **Add to plugin registry** in ContentRender component
5. **Create stories** for plugin examples

### Plugin Example

```typescript
// src/components/ContentRender/plugins/CustomPlugin.tsx
import React from 'react';

export interface CustomPluginProps {
  value: string;
  type?: string;
}

export const CustomPlugin: React.FC<CustomPluginProps> = ({
  value,
  type = 'default'
}) => {
  return (
    <div className="custom-plugin-container">
      <span className="custom-plugin-label">{type}:</span>
      <span className="custom-plugin-value">{value}</span>
    </div>
  );
};
```

## Testing Guidelines

### Component Testing

When tests are implemented, follow these patterns:

```typescript
// ComponentName.test.tsx
import { render, screen } from '@testing-library/react';
import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
  it('renders children correctly', () => {
    render(<ComponentName>Test content</ComponentName>);
    expect(screen.getByText('Test content')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(
      <ComponentName className="custom-class">Content</ComponentName>
    );
    expect(screen.getByText('Content')).toHaveClass('custom-class');
  });
});
```

### Storybook Testing

- **Visual testing**: Use Storybook for visual regression testing
- **Interaction testing**: Test component interactions in stories
- **Accessibility testing**: Use Storybook a11y addon
- **Documentation**: Stories serve as living documentation

## API Documentation Standards

### Component Documentation

Document all public APIs:

````typescript
/**
 * ContentRender component for rendering markdown with typewriter effects
 *
 * @example
 * ```tsx
 * <ContentRender
 *   content="# Hello World"
 *   typewriter={true}
 *   speed={50}
 * />
 * ```
 */
export interface ContentRenderProps {
  /** Markdown content to render */
  content: string;
  /** Enable typewriter effect animation */
  typewriter?: boolean;
  /** Typing speed in milliseconds per character */
  speed?: number;
  /** Custom CSS classes */
  className?: string;
}
````

### Hook Documentation

````typescript
/**
 * Hook for managing typewriter effect state and animations
 *
 * @param content - The text content to animate
 * @param speed - Animation speed in milliseconds
 * @returns Object with current text, completion status, and control functions
 *
 * @example
 * ```tsx
 * const { displayText, isComplete, start, pause } = useTypewriter(
 *   'Hello World',
 *   50
 * );
 * ```
 */
export function useTypewriter(content: string, speed: number = 50) {
  // Implementation
}
````

## Build and Distribution

### Build Process

The library uses Vite for building:

1. **TypeScript compilation**: Generates type definitions
2. **Bundle creation**: Creates ESM and CJS bundles
3. **Asset optimization**: Optimizes CSS and other assets
4. **Type checking**: Ensures TypeScript correctness

### Package Structure

```text
dist/
├── index.esm.js        # ES modules build
├── index.cjs.js        # CommonJS build
├── index.d.ts          # TypeScript definitions
├── assets/             # Bundled CSS and other assets
└── components/         # Individual component builds
```

### Publishing Checklist

- [ ] Version updated in `package.json`
- [ ] Build completes successfully: `npm run build`
- [ ] All tests pass: `npm test`
- [ ] Linting passes: `npm run lint`
- [ ] Storybook builds: `npm run build-storybook`
- [ ] CHANGELOG updated with changes
- [ ] Git tags applied for release

### Release Process — Publish via GitHub Action ⭐

Publishing to npm is done through the manually-triggered **Publish (manual)**
GitHub Action (`.github/workflows/publish-manual.yml`), so no local
`npm publish` (and no interactive 2FA/OTP) is needed. The old push-on-`main`
`publish.yml` is disabled (kept as `publish.yml.bk`).

#### Critical rule: formal releases must publish from `main` with human confirmation

Coding agents may initiate and publish `dev` versions only by dispatching the
**Publish (manual)** GitHub Action from a feature branch with `release_type=dev`.
Formal releases (`release_type=release`) **must publish from `main`**, and only
after a human explicitly confirms the exact version, source branch `main`, and
full commit SHA. That confirmation authorizes only those release inputs;
changing any input requires new confirmation. Before dispatch, agents must
verify that `main` still points to the confirmed commit and pass the SHA through
`confirmed_commit_sha` so the workflow can enforce the same check. The requested
version must already match `package.json` on that commit; prepare any version
change on a task branch and merge it into `main` through a PR before confirmation.
Without confirmation, agents may only prepare and validate the release inputs
and present them for confirmation. Agents must never run `npm publish` directly
for any release type themselves.

**Prerequisite — npm Trusted Publishing (OIDC)**: the workflow authenticates to
npm with no token, via GitHub OIDC. A one-time setup is required on npm: open
the package page → **Settings → Trusted Publisher → GitHub Actions** and register
this repository with workflow filename `publish-manual.yml`. The workflow
declares `id-token: write` and `contents: write` permissions and upgrades npm
to a version that supports trusted publishing; published packages get provenance
automatically. No `NPM_TOKEN`
secret is needed (tokens expire and can leak — OIDC avoids both).

**Two package types** (enter the clean base version, e.g. `0.1.128`):

| Type      | Final version   | dist-tag | Install                               |
| --------- | --------------- | -------- | ------------------------------------- |
| `dev`     | `0.1.128-dev.N` | `dev`    | `npm i markdown-flow-ui@dev` (opt-in) |
| `release` | `0.1.128`       | `latest` | `npm i markdown-flow-ui`              |

The `dev` dist-tag keeps test builds off `latest`, so normal installs are
unaffected. The Action validates the version (greater than the latest published,
not already taken) and auto-increments the `-dev.N` counter.

After either type of publish, the Action requests a sync to npmmirror and
checks the published tag and tarball. If the summary shows an unverified
mirror, [retry the mirror sync](https://npmmirror.com/sync/markdown-flow-ui).
The package is already published on npm. Do not rerun the publish workflow
to retry a mirror sync.

**Formal release workflow (publish from `main`)**:

1. Prepare the clean release version (e.g. `0.1.128`) in `package.json` and
   `package-lock.json` on a task branch, then merge it into `main` through a PR.
2. Obtain explicit human confirmation of the exact version, source branch
   `main`, and full commit SHA currently on `main`.
3. **Actions → Publish (manual) → Run workflow** → select `main` →
   `version=0.1.128`, `release_type=release`, and set `confirmed_commit_sha`
   to the full human-confirmed commit SHA.
4. The Action validates the branch, confirmed SHA, and existing package version →
   `npm run build` → publishes to `latest`. It does not change the version or push
   a version-bump commit to `main`.

**Dev release workflow (publish from a feature branch)**:

1. Create and push a feature branch from `main`.
2. **Actions → Publish (manual) → Run workflow** → select the feature branch →
   enter a clean base `version` and set `release_type=dev`.
3. The Action validates → sets the next `X.Y.Z-dev.N` version → `npm run build` →
   publishes to the `dev` dist-tag → commits the version bump to the feature branch.
4. Before opening a PR to `main`, restore a clean release version in
   `package.json` and `package-lock.json`.

#### Critical rule: PRs to `main` must carry a RELEASE version

`dev` packages are throwaway test builds for feature branches only. Before opening
(or merging) a PR into `main`, the `version` in `package.json` **must be a clean
release version** (`X.Y.Z`), never `X.Y.Z-dev.N`. This is **enforced by CI**: the
**Check release version** workflow (`.github/workflows/check-release-version.yml`)
runs on every PR into `main` and fails if the version is a pre-release/dev build.
(Add it as a required status check in the `main` ruleset to actually block merges.)

> **Why this matters**: downstream projects install `markdown-flow-ui` from its
> published releases, so `main` must only ever carry release versions. dev builds
> stay on the `dev` dist-tag / feature branches for testing and never land on `main`.

## Troubleshooting

### Common Issues and Solutions

| Issue                              | Solution                                         |
| ---------------------------------- | ------------------------------------------------ |
| Build fails with TypeScript errors | Check `tsconfig.json` and fix type errors        |
| Storybook won't start              | Clear `.storybook` cache, reinstall dependencies |
| Components not rendering           | Check imports and exports in `src/index.ts`      |
| Styling not applied                | Verify Tailwind configuration and class names    |
| Plugin not working                 | Check plugin registration in ContentRender       |
| SSE connection fails               | Verify server endpoint and CORS settings         |

### Debug Commands

```bash
# Check Node/npm versions
node --version
npm --version

# Clear dependency cache
rm -rf node_modules package-lock.json
npm install

# Check build output
npm run build
ls -la dist/

# Check Storybook
npm run storybook

# Verify package structure
npm pack --dry-run
```

## Code Quality Standards

### Language Requirements

**English-Only Policy for Code**: All code-related content MUST be written in English.

#### What MUST be in English

- **Code Comments**: All inline comments and documentation
- **Variable and Function Names**: All identifiers
- **Component Props**: All prop names and descriptions
- **Type Definitions**: Interface names, type names, and documentation
- **Error Messages**: All error messages and logging
- **Documentation**: README, API docs, and inline documentation

### Pre-commit Quality Checks

Pre-commit hooks automatically run:

- **ESLint**: Code quality and style checks
- **Prettier**: Code formatting
- **TypeScript**: Type checking
- **Lint-staged**: Only check modified files

```bash
# Manual quality check
npm run lint && npm run format:check

# Fix formatting issues
npm run format

# Fix linting issues
npm run lint:fix
```

## Additional Resources

- **React Documentation**: https://reactjs.org/
- **TypeScript Documentation**: https://www.typescriptlang.org/
- **Tailwind CSS**: https://tailwindcss.com/
- **Storybook**: https://storybook.js.org/
- **Vite**: https://vitejs.dev/
- **Conventional Commits**: https://www.conventionalcommits.org/
- **React Markdown**: https://github.com/remarkjs/react-markdown
- **Remark Plugins**: https://github.com/remarkjs/remark/blob/main/doc/plugins.md
