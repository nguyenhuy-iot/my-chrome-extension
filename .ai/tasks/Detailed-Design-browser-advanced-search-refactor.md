# Detailed Design — Refactor Browser Advanced Search

**Repository:** `nguyenhuy-iot/my-chrome-extension`
**Target branch:** `feat/browser-advanced-search`
**Document status:** Proposed / Implementation-ready
**Audience:** Internal AI coding agents, senior engineers, reviewers
**Primary goals:** readability, extensibility, maintainability, correctness, testability

---

## 0. Executive summary

This document defines the target architecture and step-by-step migration plan for the `feat/browser-advanced-search` branch.

The current implementation already has useful boundaries (`find`, `search`, `dom`, `highlight`, `content`, `background`, `shared`), but the main orchestration is concentrated inside the Find widget layer. The most important architectural risks are:

1. UI, DOM indexing, search execution, range mapping, highlighting, lifecycle, and browser shortcut handling are too tightly coupled.
2. DOM text indexing currently treats adjacent text nodes as one continuous string without an explicit block/boundary model.
3. Search-to-DOM mapping has a fallback behavior that can hide mapping errors.
4. Widget lifecycle and keyboard lifecycle have multiple sources of truth.
5. The test suite protects the pure search algorithm more strongly than the DOM/integration path where the highest correctness risk exists.
6. CI must execute tests, not only lint/type/build checks.

The target architecture uses a **feature-oriented modular design** with a lightweight separation of concerns:

```text
src/
├── entrypoints/
│   ├── content.ts
│   └── service-worker.ts
├── features/
│   └── find/
│       ├── domain/
│       │   ├── search.ts
│       │   ├── types.ts
│       │   └── errors.ts
│       ├── dom/
│       │   ├── TextIndexer.ts
│       │   └── RangeMapper.ts
│       ├── ui/
│       │   ├── FindWidget.tsx
│       │   ├── FindWidgetElement.ts
│       │   └── find-widget.css
│       ├── FindController.ts
│       └── shortcuts.ts
├── platform/
│   └── chrome/
│       ├── runtime.ts
│       └── storage.ts
└── shared/
    └── primitives/
```

The core rule is:

> **UI does not know how search works. Search does not know about DOM. DOM mapping does not know about React. Keyboard handling does not own feature state.**

The migration must preserve externally visible behavior while improving internal structure. Refactoring should be incremental, test-driven, and divided into small commits.

---

## 1. Scope

### 1.1 In scope

This design covers:

- browser advanced-find feature architecture
- content-script entry point
- keyboard shortcut handling
- find widget lifecycle
- React UI state
- search domain logic
- DOM text indexing
- search-match to `Range` mapping
- highlight lifecycle
- DOM invalidation and index reuse
- error handling
- test strategy
- CI enforcement
- future regex/whole-word/case-sensitive extensibility
- performance constraints
- migration sequence
- acceptance criteria for AI execution

### 1.2 Out of scope for the first refactor

Do not implement these unless they are already required by existing behavior:

- cross-tab search
- cross-frame search
- PDF internal search
- persistence of search history
- remote/cloud search
- Web Worker implementation for regex
- fuzzy search
- semantic/vector search
- complete redesign of visual styling
- broad unrelated repository cleanup

These may be enabled later because the target architecture should not block them, but the first migration should remain focused.

---

## 2. Source-of-truth observations from the current branch

The current branch contains a React + TypeScript + Vite + Manifest V3 extension. The repository currently has feature-relevant modules under `src/find`, `src/search`, `src/dom`, `src/highlight`, and `src/content`.

Relevant implementation points observed during review:

- `FindWidgetShadow.tsx` contains custom-element lifecycle, React mounting, search orchestration, DOM text indexing, range mapping, highlighting, navigation, scrolling, and close behavior.
- `DomTextIndexer.ts` walks text nodes and builds one logical text string, currently concatenating text without an explicit boundary model.
- `RangeMapper.ts` resolves search offsets to text-node segments and currently has a fallback path that can choose the first/last segment if an expected mapping is not found.
- `KeyboardManager` manages widget existence/state in addition to keyboard shortcuts.
- `SearchEngine` is already largely pure and independent from browser APIs.
- Search options already include concepts such as regex, case sensitivity, and whole-word matching, even though the UI does not yet expose the full option set.
- CI currently builds and checks the project but should also run the test suite.

Reference branch:

- Repository: <https://github.com/nguyenhuy-iot/my-chrome-extension/tree/feat/browser-advanced-search>

Implementation references:

- `src/find/FindWidgetShadow.tsx`
- `src/find/FindWidget.tsx`
- `src/content/keyboard.ts`
- `src/dom/DomTextIndexer.ts`
- `src/dom/RangeMapper.ts`
- `src/search/SearchEngine.ts`
- `src/search/SearchEngine.test.ts`
- `src/highlight/HighlightManager.ts`
- `.github/workflows/ci.yml`

This document assumes the above files may move, split, or be renamed as part of the migration.

---

## 3. Design goals

### G1 — Readability

A developer or AI agent should be able to open one file and understand one responsibility without reading the entire feature.

### G2 — Local reasoning

Changing search matching rules must not require understanding Web Components. Changing keyboard shortcuts must not require understanding regex. Changing highlighting must not require understanding search algorithms.

### G3 — Testability

The search algorithm, text index, range mapping, controller state transitions, and React UI behavior must be independently testable.

### G4 — Extensibility

Adding a new search option should primarily change the domain layer and UI state, not the DOM/lifecycle infrastructure.

### G5 — Performance

Do not rebuild the entire document text index for every keystroke when the underlying searchable DOM is unchanged.

### G6 — Correctness

A search match must map to the exact DOM range corresponding to the logical searchable representation. Silent fallback must not create false highlights.

### G7 — Minimal architecture

Do not introduce a heavy framework, dependency injection container, event bus, Redux, or a formal Clean Architecture layer unless a concrete requirement appears. Plain TypeScript objects/functions are preferred.

---

## 4. Non-goals / anti-patterns

The implementation must avoid:

- one giant `FindWidgetShadow`/`FindWidget` class
- static singleton state for mutable feature state unless a platform API strictly requires it
- global mutable arrays of search matches
- DOM queries spread throughout React components
- browser APIs imported into the pure search domain
- `any` introduced to simplify refactoring
- generic `shared` dumping grounds
- premature abstractions for hypothetical features
- silent recovery from invariant violations
- duplicated state such as `isOpen` plus `widget.isConnected`
- rebuilding indexes unnecessarily
- tests that only assert that a function returns something instead of exact behavior

---

## 5. Target architecture

## 5.1 Module layout

Recommended target tree:

```text
src/
├── entrypoints/
│   ├── content.ts
│   └── service-worker.ts
│
├── features/
│   └── find/
│       ├── domain/
│       │   ├── errors.ts
│       │   ├── search.ts
│       │   └── types.ts
│       │
│       ├── dom/
│       │   ├── RangeMapper.ts
│       │   ├── TextIndex.ts
│       │   └── TextIndexer.ts
│       │
│       ├── ui/
│       │   ├── FindWidget.tsx
│       │   ├── FindWidgetElement.ts
│       │   └── find-widget.css
│       │
│       ├── FindController.ts
│       └── shortcuts.ts
│
├── platform/
│   └── chrome/
│       ├── runtime.ts
│       └── storage.ts
│
└── shared/
    └── primitives/
        └── result.ts
```

If the codebase remains small, `platform/chrome` and `shared/primitives` can stay minimal. The important architectural boundary is the `features/find` grouping.

---

## 5.2 Responsibility matrix

| Module                   | Owns                                         | Must not own                             |
| ------------------------ | -------------------------------------------- | ---------------------------------------- |
| `entrypoints/content.ts` | bootstrapping content-script feature         | search algorithm, DOM traversal details  |
| `shortcuts.ts`           | key -> command mapping                       | widget DOM manipulation                  |
| `FindController`         | feature orchestration and stateful use cases | React rendering, low-level DOM traversal |
| `domain/search.ts`       | matching logic                               | `document`, `window`, `Range`, CSS       |
| `domain/types.ts`        | domain contracts                             | browser-specific types where avoidable   |
| `dom/TextIndexer.ts`     | document -> searchable text/index            | search UI state                          |
| `dom/TextIndex.ts`       | immutable index representation               | DOM mutation handling policy             |
| `dom/RangeMapper.ts`     | match offsets -> DOM `Range`                 | React state                              |
| `HighlightManager`       | visual highlight lifecycle                   | search algorithm                         |
| `FindWidget.tsx`         | rendering + UI state presentation            | TreeWalker, Range, MutationObserver      |
| `FindWidgetElement.ts`   | custom element + Shadow DOM                  | search rules                             |
| `service-worker.ts`      | extension background lifecycle               | page search implementation               |
| `platform/chrome/*`      | wrappers for Chrome APIs                     | product-specific find logic              |

---

## 6. Core domain contracts

The following contracts are normative. AI agents should prefer these types rather than inventing similar ones.

### 6.1 Search options

```ts
export interface SearchOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}
```

Defaults:

```ts
export const DEFAULT_SEARCH_OPTIONS: SearchOptions = {
  caseSensitive: false,
  wholeWord: false,
  regex: false,
};
```

The defaults must live in one place.

Do not repeat literal option objects throughout the UI/controller.

---

### 6.2 Match

```ts
export interface TextMatch {
  start: number;
  end: number;
}
```

Invariant:

```text
0 <= start < end <= searchableText.length
```

Zero-length matches must not be returned to the UI/highlighter.

---

### 6.3 Search result

Use a discriminated union:

```ts
export type SearchResult =
  | {
      ok: true;
      matches: TextMatch[];
    }
  | {
      ok: false;
      error: SearchError;
    };
```

Recommended errors:

```ts
export type SearchError =
  | { code: "INVALID_REGEX"; message: string }
  | { code: "QUERY_TOO_LONG"; message: string };
```

Do not use:

```ts
Match[] | { error: string }
```

and do not detect success using `Array.isArray`.

---

## 6.4 Text index

The text index is the contract between DOM traversal and search/range mapping.

```ts
export interface TextSegment {
  node: Text;
  textStart: number;
  textEnd: number;
}

export interface TextIndex {
  root: Element;
  text: string;
  segments: readonly TextSegment[];
  version: number;
}
```

Invariant:

```text
segment.textStart <= segment.textEnd
segment.textStart/end refer to offsets inside TextIndex.text
segments are sorted by textStart
segments do not overlap
```

---

## 6.5 Range mapping

```ts
export interface RangeMapper {
  toRange(index: TextIndex, match: TextMatch): Range | null;
}
```

Important:

- `null` means mapping failed and must be handled explicitly.
- Never silently map to the first/last segment.
- Do not throw for ordinary stale-index conditions.
- Optional diagnostic logging may be added in development builds.

---

## 7. Search domain design

## 7.1 Convert `SearchEngine` to a pure function module

Prefer:

```ts
export function search(
  text: string,
  query: string,
  options: SearchOptions,
): SearchResult;
```

Instead of:

```ts
class SearchEngine {
  static search(...)
}
```

A class may be introduced later if the search implementation requires state or strategy injection. Do not add it now.

---

## 7.2 Search pipeline

The search function should be conceptually split into these internal responsibilities:

```text
normalize query
   ↓
select literal / regex mode
   ↓
apply case policy
   ↓
apply whole-word policy
   ↓
collect non-overlapping matches
   ↓
validate result invariants
```

The public function can remain small while internal helper functions provide clarity.

Suggested helpers:

```ts
findLiteralMatches(...)
findRegexMatches(...)
escapeRegexLiteral(...)
buildWholeWordPattern(...)
```

Avoid over-fragmenting into one-file-per-helper.

---

## 7.3 Whole-word semantics

Current `\\b`-based behavior is acceptable only as a first implementation, but the implementation must be covered with Unicode-focused tests.

At minimum, test:

- ASCII words
- accented Latin characters
- Vietnamese text
- punctuation boundaries
- CJK behavior

Do not silently claim universal linguistic word support.

If requirements expand, introduce a dedicated word-boundary strategy rather than modifying unrelated matching code.

---

## 7.4 Regex safety

The first refactor keeps regex execution on the main thread to minimize scope, but the domain must remain DOM-free so that regex can be moved to a Web Worker later.

Guard against:

- invalid patterns
- zero-length matches
- pathological very large input

Do not add a third-party regex engine unless a concrete requirement exists.

---

## 8. DOM text indexing design

This is the most important correctness redesign.

## 8.1 Problem to solve

A DOM tree is not a flat string. Example:

```html
<div>Hello</div>
<div>World</div>
```

should not automatically become a searchable sequence in which `loWo` is treated as a visible contiguous word.

The indexer must define what counts as searchable adjacency.

---

## 8.2 Searchable node policy

Default policy:

- traverse text nodes under the target root
- skip the extension's own widget subtree
- skip nodes inside elements that are obviously non-searchable
- preserve visible block boundaries
- preserve enough metadata to map a text offset back to DOM

Initial skip list may include:

```text
SCRIPT
STYLE
NOSCRIPT
TEMPLATE
```

and the widget host itself.

Do not add a broad selector blacklist without tests.

---

## 8.3 Boundary model

The indexer must distinguish:

1. contiguous text within the same text flow
2. whitespace between inline text
3. block-level boundaries

Recommended approach:

- append text node content as-is
- normalize only where the product requirement explicitly says normalization is needed
- insert a synthetic logical separator for block boundaries
- mark synthetic separators so they cannot be mapped back to DOM characters

The simplest implementation is to represent the logical text as segments plus boundary metadata instead of pretending every character is a DOM character.

Example model:

```ts
export type TextPart =
  | {
      kind: "dom-text";
      node: Text;
      text: string;
      logicalStart: number;
      logicalEnd: number;
    }
  | {
      kind: "separator";
      value: " ";
      logicalStart: number;
      logicalEnd: number;
    };
```

The exact data structure may be simplified, but the invariant must remain: **synthetic characters are never mapped to a DOM text node.**

---

## 8.4 Index build API

```ts
export interface TextIndexer {
  build(root: Element): TextIndex;
}
```

Implementation should be deterministic.

Given the same DOM snapshot and policy, output the same text and segment ordering.

---

## 8.5 Index caching

The controller should reuse the index while the searchable DOM is unchanged.

Target behavior:

```text
first query
  -> build index
  -> search

second query
  -> reuse index
  -> search

third query
  -> reuse index
  -> search

DOM mutation affecting searchable content
  -> invalidate index
  -> next query rebuilds
```

Do not rebuild on every keystroke by default.

---

## 8.6 MutationObserver policy

Use `MutationObserver` only to invalidate the cached index, not to rebuild immediately for every mutation.

Recommended behavior:

```text
MutationObserver callback
  -> mark index dirty
  -> clear pending stale results if required
```

The next search action performs a rebuild.

Optionally debounce invalidation notifications, but do not over-engineer the first implementation.

Always disconnect the observer when the controller/widget closes.

---

## 8.7 Stale result handling

A search result must be associated with an index version.

Example:

```ts
interface SearchSnapshot {
  indexVersion: number;
  matches: readonly TextMatch[];
}
```

Before applying highlights, verify the snapshot version matches the current index.

If not, discard the result and re-run against the new index.

This prevents stale `Range` objects after page mutation.

---

## 9. RangeMapper design

## 9.1 Responsibilities

`RangeMapper` converts a logical match:

```text
[start, end)
```

into a DOM `Range` based on the text index.

It must not perform searching.

---

## 9.2 Mapping algorithm

For each boundary:

```text
find segment containing logical offset
calculate local text-node offset
set Range start/end
```

Use binary search over sorted segments if performance becomes relevant.

Pseudo-code:

```ts
function findSegment(segments, offset): number {
  // upper-bound search
}

function toRange(index, match): Range | null {
  validateMatch(match, index.text.length);

  const startSegment = findSegmentForOffset(index.segments, match.start);
  const endSegment = findSegmentForOffset(index.segments, match.end - 1);

  if (!startSegment || !endSegment) {
    return null;
  }

  // Reject mapping across synthetic separators if the selected range would
  // include characters that have no direct DOM representation, unless the
  // product explicitly defines a valid cross-boundary mapping.

  const range = document.createRange();
  range.setStart(startSegment.node, localStartOffset(...));
  range.setEnd(endSegment.node, localEndOffset(...));
  return range;
}
```

The exact cross-boundary policy must be encoded in tests, not just comments.

---

## 9.3 No silent fallback

Forbidden:

```ts
const start = foundStart ?? segments[0];
const end = foundEnd ?? segments[segments.length - 1];
```

Required:

```ts
if (!foundStart || !foundEnd) {
  return null;
}
```

This is an architectural invariant.

---

## 10. Highlighting design

`HighlightManager` remains an infrastructure object inside the `find` feature.

Recommended API:

```ts
interface HighlightManager {
  clear(): void;
  show(ranges: readonly Range[], activeIndex: number): void;
}
```

If the current implementation relies on CSS Highlight API, keep all API-specific code inside this module.

The controller should only say:

```ts
highlighter.show(ranges, currentIndex);
```

It should not know the CSS highlight names or browser APIs.

On close:

```text
controller.close()
  -> highlighter.clear()
  -> observer.disconnect()
  -> detach UI
```

Highlight cleanup must be idempotent.

---

## 11. FindController design

This is the central orchestration layer.

It owns use cases, not rendering.

### 11.1 Responsibilities

`FindController` owns:

- opening/closing feature state
- current query
- current search options
- current index snapshot
- current match list
- current match position
- calling search
- converting matches to ranges
- telling highlighter what to render
- next/previous navigation
- invalidation handling

It does not own:

- React components
- JSX
- key event parsing
- low-level TreeWalker details
- Chrome APIs unrelated to find

---

## 11.2 Suggested controller API

```ts
export interface FindController {
  open(): void;
  close(): void;
  isOpen(): boolean;

  setQuery(query: string): void;
  setOptions(options: SearchOptions): void;

  next(): void;
  previous(): void;

  subscribe(listener: () => void): () => void;
  getState(): FindState;
}
```

Alternative: if React is the only consumer, a simpler callback-driven interface is acceptable. Do not introduce a general event emitter unless multiple independent consumers appear.

---

## 11.3 Controller state

```ts
export interface FindState {
  open: boolean;
  query: string;
  options: SearchOptions;
  matches: readonly TextMatch[];
  currentIndex: number;
  error: SearchError | null;
  status: "idle" | "searching" | "ready";
}
```

State invariants:

```text
open=false -> matches=[] and currentIndex=0
query="" -> matches=[] and currentIndex=0
matches=[] -> currentIndex=0
matches.length>0 -> 0 <= currentIndex < matches.length
error!=null -> status may be idle or ready, but UI must render the error
```

---

## 11.4 Search execution flow

```text
setQuery(query)
  -> update state query
  -> if empty: clear matches/highlights
  -> debounce
  -> get or rebuild current TextIndex
  -> search(index.text, query, options)
  -> handle SearchResult
  -> map matches to ranges
  -> drop invalid mappings and record diagnostics
  -> update match state
  -> highlight
  -> scroll active match into view
```

The controller should own this flow so the UI stays declarative.

---

## 12. React UI design

## 12.1 FindWidget should be a view, not a service

React responsibilities:

- input
- match count
- current match index
- buttons
- option controls
- error text
- focus management
- keyboard interaction inside the widget

React should not:

- call `TreeWalker`
- create `Range`
- call `CSS.highlights`
- know `TextSegment`
- know how matching works

---

## 12.2 State ownership

Prefer one authoritative state owner.

Two acceptable approaches:

### Option A — Controller as source of truth

React subscribes via `useSyncExternalStore`.

Use this if the controller has meaningful lifecycle outside React.

### Option B — React owns feature state, services are pure

Use `useReducer` plus services.

Use this if the widget is the only lifecycle owner.

For this project, **Option A is recommended** because the feature is created/destroyed by the content script and includes non-React DOM infrastructure.

---

## 12.3 Focus management

The input should focus through React `ref` + effect.

Do not query the Shadow DOM immediately after `appendChild` and assume React has already committed the input.

Example:

```tsx
const inputRef = useRef<HTMLInputElement>(null);

useEffect(() => {
  inputRef.current?.focus();
}, []);
```

If focus restoration to the previously focused element is desired, save that element in the controller/element lifecycle and restore it on close.

---

## 13. Custom Element design

`FindWidgetElement` should have one responsibility: host a React root inside Shadow DOM.

Recommended lifecycle:

```text
constructor
  -> attachShadow

connectedCallback
  -> create React root
  -> render <FindWidget .../>

updated properties/events
  -> update React props

disconnectedCallback
  -> unmount React root
  -> release references
```

The custom element must not:

- run the search algorithm
- index the DOM
- manage match arrays
- manage keyboard shortcuts

---

## 13.1 Close behavior

Use one close path.

Recommended:

```text
UI close button
  -> onClose()
  -> controller.close()
  -> widget host removed

Escape
  -> shortcut command
  -> controller.close()
  -> widget host removed
```

Do not maintain separate close semantics.

If the Custom Element emits a `close` event, the host that owns the element must explicitly listen and perform the actual removal.

---

## 13.2 Custom element registration

Use defensive registration for development/HMR:

```ts
if (!customElements.get("myext-find-widget")) {
  customElements.define("myext-find-widget", FindWidgetElement);
}
```

The exact tag name should remain stable unless there is a migration requirement.

---

## 14. Shortcut architecture

`shortcuts.ts` translates browser keyboard events into feature commands.

Suggested shape:

```ts
export interface ShortcutManager {
  start(): void;
  stop(): void;
}
```

Internally:

```text
KeyboardEvent
  -> match shortcut definition
  -> execute command
```

Example command table:

```ts
const shortcuts = [
  {
    key: "f",
    ctrlOrMeta: true,
    shift: true,
    action: () => controller.open(),
  },
  {
    key: "Escape",
    action: () => controller.close(),
  },
];
```

Do not let the keyboard layer append/remove the widget directly.

The keyboard layer should not contain `FindState`.

---

## 15. Entrypoint design

Content entrypoint should be minimal:

```ts
const controller = createFindFeature({
  root: document.body,
});

const shortcuts = createShortcutManager(controller);
shortcuts.start();
```

If the feature should be lazily loaded, keep the entrypoint even smaller and load the find feature only on first activation.

Service worker remains separate from page search.

---

## 16. Platform abstraction

Chrome APIs should live behind thin wrappers when they are used.

Example:

```ts
export interface Storage {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
}
```

Do not create wrappers for APIs that are used in exactly one obvious place and add no testability value.

Delete dead scaffolding rather than preserving speculative abstractions.

---

## 17. `shared` policy

The `shared` folder is not a second architecture layer.

Allowed contents:

- truly generic primitives
- generic result types
- cross-feature utility code
- stable platform-neutral contracts

Not allowed:

- feature-specific search types
- find-specific state
- arbitrary helper functions that happened to be used twice
- temporary code whose natural ownership is still unclear

When unsure, keep code local to `features/find`.

---

## 18. Mutation and invalidation model

The feature must remain correct when the page changes after opening the widget.

### Required behavior

When searchable DOM changes:

1. mark the index dirty
2. invalidate current range objects
3. clear or mark existing highlights stale
4. retain query/options
5. rebuild on next search/update

### Avoid

Re-running an expensive full search inside every `MutationObserver` callback.

### Optional optimization

If the page receives very frequent mutations, debounce the next rebuild request.

---

## 19. Performance design

## 19.1 Baseline targets

For a normal article-sized page:

- opening the widget should feel immediate
- first search should complete within a frame or two for ordinary documents
- typing should remain responsive
- repeated searches on an unchanged DOM should not rebuild the text index

For very large pages:

- avoid unnecessary repeated `TreeWalker` traversal
- avoid O(number of segments) lookup per match when match counts become large

---

## 19.2 Complexity targets

### Index build

Expected:

```text
O(number of searchable text nodes + text length)
```

### Literal search

A straightforward implementation may be O(text length × query length); optimize only after measurement.

### Range lookup

Target:

```text
O(log number_of_segments)
```

per boundary when using binary search.

Do not optimize prematurely if current usage is small; the design should merely avoid blocking later optimization.

---

## 19.3 Regex performance

The first release can stay synchronous, but the domain layer must remain isolated enough to move regex matching to a worker.

Potential future architecture:

```text
content script
  -> serializable TextIndex.text
  -> worker
  -> SearchResult
  -> content script RangeMapper
```

Do not send DOM nodes or `Range` objects to the worker.

---

## 20. Accessibility design

The refactor should not regress accessibility.

Minimum requirements:

- input has an accessible label
- buttons have accessible names
- result count is announced appropriately if the existing UI supports it
- focus returns predictably when closing
- Escape closes the widget
- keyboard-only use remains possible
- highlight styling must not be the only indication of the active match

Accessibility changes should stay inside UI components, not leak into domain/search code.

---

## 21. Error handling

### Domain errors

Expected and user-correctable search errors use typed `SearchError` values.

### Infrastructure errors

Unexpected DOM/API failures should be caught at the controller boundary where appropriate, logged in development, and converted into safe UI state.

### Invariant failures

Do not silently recover from impossible internal states.

For example, if a `TextMatch` violates:

```text
start < end
end <= text.length
```

fail fast in development tests and return a safe result in production where appropriate.

---

## 22. Testing strategy

Testing must be layered.

## 22.1 Unit tests — domain

Required tests for search:

### Literal

- single match
- multiple matches
- overlapping potential matches
- no match
- empty query
- case-insensitive
- case-sensitive

### Whole-word

- exact word
- substring should not match
- punctuation boundary
- Unicode cases

### Regex

- valid regex
- invalid regex
- multiple matches
- zero-length regex behavior

### Result invariants

Every returned match must satisfy:

```text
0 <= start < end <= text.length
```

---

## 22.2 Unit tests — TextIndexer

Required DOM fixtures:

```html
<div>Hello</div>
<div>World</div>
```

```html
<span>Hel</span><span>lo</span>
```

```html
<p>Hello <strong>world</strong></p>
```

```html
<script>
  console.log("must not be searched");
</script>
<div>visible</div>
```

Test:

- segment ordering
- offsets
- skipped nodes
- widget subtree exclusion
- block boundaries
- empty text nodes
- nested elements

Exact expected logical text must be asserted.

---

## 22.3 Unit tests — RangeMapper

Test:

- match entirely inside one text node
- match crossing multiple text nodes where product semantics allow it
- match starting at node boundary
- match ending at node boundary
- invalid offset
- stale/removed node
- mapping involving synthetic separator

The tests must assert actual `Range.startContainer`, `startOffset`, `endContainer`, and `endOffset`.

Do not settle for `range != null`.

---

## 22.4 Unit tests — HighlightManager

Test:

- clear before show
- show multiple ranges
- active match state
- repeated show is idempotent
- clear is idempotent

Mock browser-specific highlight APIs only at this boundary.

---

## 22.5 Controller tests

Test state transitions:

```text
open
close
setQuery
clearQuery
setOptions
next
previous
search error
DOM invalidation
stale result
```

Examples:

```text
open -> open=true
close -> open=false, matches=[], currentIndex=0
query="foo" -> search scheduled
query="" -> highlights cleared
matches=3, currentIndex=2 -> next wraps to 0
matches=3, currentIndex=0 -> previous wraps to 2
```

Use spies/fakes for indexer, search function, mapper, and highlighter.

---

## 22.6 React/component tests

Test user-visible behavior:

- typing query
- result count
- next/previous button
- close button
- error message
- focus on mount
- option toggles

Do not duplicate low-level search algorithm tests here.

---

## 22.7 Integration tests

At minimum, have one end-to-end-ish flow using a real DOM fixture:

```text
DOM
 -> TextIndexer
 -> Search
 -> RangeMapper
 -> HighlightManager
```

This protects the highest-risk contract.

---

## 23. CI requirements

CI must run at least:

```bash
npm ci
npm run test
npm run check:all
npm run build
```

If the project exposes a dedicated typecheck command, keep it in `check:all` or run it explicitly.

A pull request must fail if:

- tests fail
- typecheck fails
- lint fails
- formatting validation fails
- build fails

Optional future jobs:

- coverage threshold
- browser integration tests
- bundle-size check

---

## 24. Migration strategy

The migration must be incremental.

Do not rewrite the entire feature in one commit.

### Phase 0 — freeze behavior

Before moving code:

1. run existing tests
2. build extension
3. manually verify current behavior
4. add regression tests for existing behavior
5. record known bugs without hiding them in the refactor

Deliverable:

- baseline green build
- baseline tests

---

### Phase 1 — extract pure search domain

Actions:

1. Move search types to `features/find/domain/types.ts`.
2. Move search errors to `features/find/domain/errors.ts`.
3. Convert `SearchEngine` static method to pure function.
4. Preserve behavior.
5. Keep existing tests passing.

Do not touch React/UI in this phase except imports.

Commit shape:

```text
refactor(find): isolate search domain
```

---

### Phase 2 — redesign TextIndex

Actions:

1. Define `TextIndex` and `TextSegment`.
2. Rewrite `DomTextIndexer` around the new contract.
3. Define searchable node policy.
4. Define boundary behavior.
5. Add exhaustive indexer tests.

Important:

Do not optimize for speed before correctness is proven.

Commit:

```text
refactor(find): introduce explicit text index model
```

---

### Phase 3 — make RangeMapper strict

Actions:

1. Convert mapping API to `Range | null`.
2. Remove silent first/last segment fallback.
3. Add exact offset tests.
4. Add boundary-crossing tests.
5. Add optional binary search only if simple.

Commit:

```text
refactor(find): make range mapping explicit and strict
```

---

### Phase 4 — introduce FindController

Actions:

1. Create `FindState`.
2. Create `FindController`.
3. Inject indexer, search function, mapper, highlighter.
4. Move search/navigation/highlight orchestration out of the Web Component.
5. Add controller tests.

At the end of this phase, the widget layer should not know TreeWalker/search/range mapping details.

Commit:

```text
refactor(find): introduce find controller
```

---

### Phase 5 — simplify React widget

Actions:

1. Move focus to React refs/effects.
2. Keep UI state presentation in React.
3. Remove imperative `render()` calls where possible.
4. Wire actions to the controller.
5. Add UI tests.

Commit:

```text
refactor(find): make widget declarative
```

---

### Phase 6 — simplify Custom Element

Actions:

1. Rename/split `FindWidgetShadow.tsx` into `ui/FindWidgetElement.ts`.
2. Keep only Shadow DOM + React mounting.
3. Ensure unmount in `disconnectedCallback`.
4. Add HMR-safe custom element registration.
5. Add close lifecycle handling.

Commit:

```text
refactor(find): isolate custom element host
```

---

### Phase 7 — keyboard separation

Actions:

1. Extract shortcut matching to `shortcuts.ts`.
2. Make shortcut actions call controller commands.
3. Remove widget append/remove logic from keyboard code.
4. Remove duplicate `isOpen` state where possible.
5. Add keyboard tests.

Commit:

```text
refactor(find): separate shortcut handling from widget lifecycle
```

---

### Phase 8 — cache index and invalidate on mutation

Actions:

1. Cache `TextIndex` in controller/feature scope.
2. Add MutationObserver.
3. Invalidate on relevant DOM changes.
4. Associate search snapshot with index version.
5. Prevent stale results from being applied.
6. Add mutation tests.

Commit:

```text
perf(find): cache text index and invalidate on mutation
```

Do this only after correctness tests are green.

---

### Phase 9 — CI enforcement

Actions:

1. Add `npm run test` to CI.
2. Ensure typecheck/lint/build still run.
3. Add integration test command if introduced.

Commit:

```text
ci: run find tests in pull requests
```

---

## 25. Proposed file-by-file migration map

### Current -> target

```text
src/find/FindWidgetShadow.tsx
  -> src/features/find/ui/FindWidgetElement.ts
  -> src/features/find/FindController.ts
```

```text
src/find/FindWidget.tsx
  -> src/features/find/ui/FindWidget.tsx
```

```text
src/search/SearchEngine.ts
  -> src/features/find/domain/search.ts
```

```text
src/search/types.ts
  -> src/features/find/domain/types.ts
```

```text
src/dom/DomTextIndexer.ts
  -> src/features/find/dom/TextIndexer.ts
  + src/features/find/dom/TextIndex.ts
```

```text
src/dom/RangeMapper.ts
  -> src/features/find/dom/RangeMapper.ts
```

```text
src/highlight/HighlightManager.ts
  -> src/features/find/dom/HighlightManager.ts
```

```text
src/content/keyboard.ts
  -> src/features/find/shortcuts.ts
```

```text
src/content/...
  -> src/entrypoints/content.ts
```

Only move a file when there is a concrete ownership reason. Do not perform cosmetic file moves without updating architecture.

---

## 26. Dependency rules

These rules are strict.

### Allowed

```text
domain -> standard TypeScript only
DOM -> domain types + browser DOM APIs
controller -> domain + DOM + highlight
UI -> controller contract / UI types
entrypoint -> feature factory/controller
platform -> browser APIs
```

### Forbidden

```text
domain -> React

domain -> document/window

domain -> Chrome APIs

UI -> TreeWalker
UI -> CSS.highlight API
UI -> SearchEngine internals

shortcut -> DOM traversal
shortcut -> React internals

service-worker -> find UI
```

A lint rule/import boundary can be added later, but code review must already enforce the rule.

---

## 27. Dependency injection guidance

Do not add a dependency injection library.

Construct dependencies explicitly:

```ts
const searchController = new FindController({
  indexer: new TextIndexer(),
  search: search,
  mapper: new RangeMapper(),
  highlighter: new HighlightManager(),
  root: document.body,
});
```

This is sufficient for tests and keeps construction visible.

---

## 28. Naming conventions

Use names that reveal responsibility.

Prefer:

- `TextIndexer` over `DomHelper`
- `RangeMapper` over `RangeUtil`
- `FindController` over `FindManager`
- `SearchResult` over `Result`
- `SearchOptions` over `Options`
- `FindState` over `State`
- `createFindFeature` over `init`

Avoid vague names:

- manager
- helper
- util
- common
- sharedService
- handler (unless it handles one well-defined event boundary)

---

## 29. API design rules

1. Public functions should have explicit parameter and return types.
2. Return immutable/read-only collections where practical.
3. Avoid boolean parameter explosions.
4. Prefer named option objects.
5. Use discriminated unions for recoverable variants.
6. Do not encode state in magic strings when a union works.
7. Avoid exceptions for expected user input errors.
8. Keep browser-specific types at infrastructure boundaries.

Bad:

```ts
search(text, query, false, false, true);
```

Good:

```ts
search(text, query, {
  caseSensitive: false,
  wholeWord: false,
  regex: true,
});
```

---

## 30. State transition table

| Event                  | Required state update                             |
| ---------------------- | ------------------------------------------------- |
| `OPEN`                 | `open=true`, focus input                          |
| `CLOSE`                | `open=false`, matches cleared, highlights cleared |
| `QUERY_CHANGED("abc")` | update query, debounce search                     |
| `QUERY_CHANGED("")`    | clear matches immediately                         |
| `OPTIONS_CHANGED`      | update options, rerun search if query non-empty   |
| `SEARCH_SUCCESS`       | set matches, currentIndex=0 when matches exist    |
| `SEARCH_ERROR`         | clear stale matches, expose error                 |
| `NEXT`                 | advance with wrap-around                          |
| `PREVIOUS`             | decrement with wrap-around                        |
| `DOM_INVALIDATED`      | mark index dirty, invalidate ranges/highlights    |

---

## 31. Navigation semantics

Navigation must be deterministic.

For `N` matches:

```text
next(i)     = (i + 1) mod N
previous(i) = (i - 1 + N) mod N
```

When `N = 0`:

```text
next/previous -> no-op
currentIndex = 0
```

The controller owns this logic so UI buttons and keyboard shortcuts use exactly the same semantics.

---

## 32. Scroll behavior

Scrolling active match into view is a side effect of navigation/search.

Do not call scrolling from JSX render.

Controller/highlight layer should do:

```text
active range updated
  -> scroll active target into view
```

Use a safe, non-disruptive behavior unless the product specifies otherwise.

---

## 33. Debounce behavior

Debounce only the expensive search work.

Input rendering should remain immediate.

Recommended conceptual sequence:

```text
user types
  -> UI updates immediately
  -> controller receives query
  -> debounce search execution
```

Avoid placing debounce logic in both UI and controller.

There must be one owner of debounce scheduling.

Prefer controller ownership because the controller is also responsible for stale-result handling.

---

## 34. Stale asynchronous work

Even if search is currently synchronous, the architecture must tolerate future async search.

Use a monotonically increasing request id:

```ts
const requestId = ++this.searchRequestId;

const result = await this.runSearch(...);

if (requestId !== this.searchRequestId) {
  return; // stale result
}
```

If the implementation stays fully synchronous, this can be omitted until async work is introduced. Do not add fake async complexity without need.

---

## 35. Logging and diagnostics

Normal user flow should not produce noisy console logs.

Development diagnostics may include:

```text
index build time
text length
segment count
match count
range mapping failures
```

Do not log full page text or search queries in production diagnostics.

Diagnostic helpers should be local to the feature and easy to disable.

---

## 36. Security and robustness notes

Search query is user-controlled.

Requirements:

- never inject query into HTML
- never build unsanitized HTML using query text
- escape literal search strings before turning them into regex source
- validate regex errors
- avoid unbounded recursion in DOM traversal
- skip non-searchable script/style/template content

If query text is displayed in UI, use normal React text rendering, not `dangerouslySetInnerHTML`.

---

## 37. Build and packaging constraints

The refactor must preserve:

- Manifest V3 compatibility
- Vite build
- content-script execution model
- Shadow DOM isolation
- browser extension loading flow

Do not introduce Node-only APIs into content scripts.

Any package added to production code must have a concrete benefit and a maintenance justification.

---

## 38. README/documentation update

After the refactor, update README to describe:

- feature purpose
- shortcut
- supported search modes
- development commands
- test commands
- architecture at a high level
- known limitations

Recommended commands section:

```bash
npm install
npm run dev
npm run test
npm run check:all
npm run build
```

Do not document unsupported behavior.

---

## 39. Review checklist for every refactor PR

### Architecture

- [ ] UI does not access search internals.
- [ ] Domain remains browser-independent.
- [ ] Keyboard layer only maps events to commands.
- [ ] Controller owns orchestration.
- [ ] DOM index and range mapping are isolated.
- [ ] No new global mutable singleton state.

### Correctness

- [ ] Existing behavior preserved unless intentionally changed.
- [ ] DOM boundary cases tested.
- [ ] Range offsets exact.
- [ ] Invalid mappings do not silently fall back.
- [ ] Search errors are typed.
- [ ] Stale results cannot overwrite current state.

### Maintainability

- [ ] One responsibility per file.
- [ ] Names communicate purpose.
- [ ] No generic `Util`/`Manager` additions without justification.
- [ ] New shared code has more than one clear owner.

### Testing

- [ ] Unit tests updated.
- [ ] Integration path covered.
- [ ] Controller transitions covered.
- [ ] CI executes tests.

### Performance

- [ ] No full index rebuild on every query when DOM is unchanged.
- [ ] MutationObserver is cleaned up.
- [ ] No unnecessary React re-render loops introduced.

---

## 40. AI execution protocol

This section is normative for an internal coding AI.

### 40.1 Before editing

1. Read repository instructions from `.ai/`, `GEMINI.md`, and project-level docs if present.
2. Inspect the current branch and package scripts.
3. Run tests and build before changes.
4. Record failures that predate the refactor.
5. Do not assume a filename from this document still exists; locate the current implementation first.

### 40.2 While editing

For each phase:

1. make the smallest coherent change
2. update types first when introducing a contract
3. add/update tests before or together with behavior changes
4. run focused tests
5. run lint/typecheck
6. run full test suite before moving to the next phase
7. keep commits logically separable when git workflow permits

### 40.3 AI must not

- rewrite unrelated files
- upgrade dependencies without a reason
- change UI behavior accidentally
- delete tests merely because they are inconvenient
- replace exact tests with snapshots only
- suppress TypeScript errors with `as any`
- use broad `eslint-disable` directives to finish faster
- hide behavior changes inside “refactor” commits

### 40.4 When an ambiguity is encountered

Use this decision order:

1. preserve existing user-visible behavior
2. preserve the architectural boundaries in this document
3. prefer the simpler local design
4. add a test that records the chosen behavior
5. document only genuinely non-obvious decisions

Do not ask for clarification when a safe behavior can be chosen locally and captured by tests.

---

## 41. Definition of done

The refactor is complete when all of the following are true:

1. `FindWidgetShadow.tsx` is no longer a god object.
2. Search logic is browser-independent and independently tested.
3. DOM text indexing has explicit boundary semantics.
4. Range mapping has no silent fallback.
5. FindController owns orchestration/state transitions.
6. React UI does not traverse the page DOM for search.
7. Keyboard handling does not directly manage widget DOM lifecycle.
8. Widget close works identically from button and Escape paths.
9. Text index is reused while DOM is unchanged.
10. Mutation invalidation cleans up correctly.
11. Controller handles stale search/index versions safely.
12. CI runs tests plus checks and build.
13. README reflects the real feature and development workflow.
14. Existing intended behavior remains intact.
15. All new architectural boundaries have tests.

---

## 42. Suggested final public surface

The end state should expose only a small feature factory to the content entrypoint.

Example:

```ts
export function createFindFeature(options: { root: HTMLElement }): {
  open(): void;
  close(): void;
  destroy(): void;
} {
  // construct dependencies
  // construct controller
  // construct shortcut manager
  // return small public API
}
```

Then content startup becomes conceptually:

```ts
const findFeature = createFindFeature({
  root: document.body,
});

findFeature.open();
```

This makes the rest of the extension independent from the internal find architecture.

---

## 43. Target end-state flow

```text
                   ┌─────────────────────────────┐
                   │      content entrypoint     │
                   └──────────────┬──────────────┘
                                  │
                                  ▼
                   ┌─────────────────────────────┐
                   │      ShortcutManager        │
                   └──────────────┬──────────────┘
                                  │ commands
                                  ▼
                   ┌─────────────────────────────┐
                   │       FindController        │
                   │                             │
                   │ state + lifecycle + flow    │
                   └──────┬───────┬───────┬──────┘
                          │       │       │
                          │       │       │
                          ▼       ▼       ▼
                     ┌──────┐ ┌──────┐ ┌──────────────┐
                     │Search│ │Index │ │Highlighter   │
                     └──┬───┘ └──┬───┘ └──────────────┘
                        │        │
                        │        └───────────────┐
                        ▼                        │
                   TextMatch[]                  │
                        │                        │
                        └─────────┬──────────────┘
                                  ▼
                           ┌────────────┐
                           │RangeMapper │
                           └─────┬──────┘
                                 │ Range[]
                                 ▼
                           HighlightManager

                   ┌─────────────────────────────┐
                   │         React UI             │
                   │ query / count / navigation  │
                   └────────────┬────────────────┘
                                │ actions/state
                                └───────────────► Controller
```

---

## 44. Recommended implementation order for an AI agent

Use this exact order unless repository constraints require otherwise:

```text
1. Baseline tests/build
2. Domain types + Search function
3. Search tests
4. TextIndex model
5. TextIndexer + tests
6. Strict RangeMapper + tests
7. FindController + tests
8. Move highlighting behind controller
9. Simplify React widget
10. Simplify Custom Element
11. Extract shortcut layer
12. Fix single-source lifecycle
13. Add index cache
14. Add MutationObserver invalidation
15. Add stale-version protection
16. CI test command
17. README update
18. Final full test/build/manual verification
```

Do not jump to step 13 before steps 4–8 are stable.

---

## 45. Final architectural principles

The project should follow these principles after refactor:

### Principle 1 — Domain first

Search rules are product logic, not DOM logic.

### Principle 2 — DOM is an adapter

DOM traversal and `Range` creation are infrastructure around the domain.

### Principle 3 — UI is a projection

React renders state; it does not own low-level page search mechanics.

### Principle 4 — One source of truth

The feature should have one authoritative lifecycle/state owner.

### Principle 5 — Fail explicitly

A mapping failure is a mapping failure, not an excuse to guess.

### Principle 6 — Cache intentionally

The page text index is derived data. Reuse it until invalidated.

### Principle 7 — Tests define boundaries

When architecture depends on a subtle DOM rule, encode that rule in a test.

### Principle 8 — Simplicity over ceremony

Use plain TypeScript modules and explicit dependencies. Add abstractions only when they reduce real coupling.

---

## Appendix A — Example type definitions

```ts
// domain/types.ts

export interface SearchOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}

export interface TextMatch {
  start: number;
  end: number;
}

export interface SearchSuccess {
  ok: true;
  matches: readonly TextMatch[];
}

export interface SearchFailure {
  ok: false;
  error: SearchError;
}

export type SearchResult = SearchSuccess | SearchFailure;

export type SearchError =
  | { code: "INVALID_REGEX"; message: string }
  | { code: "QUERY_TOO_LONG"; message: string };
```

```ts
// dom/TextIndex.ts

export interface TextSegment {
  node: Text;
  textStart: number;
  textEnd: number;
}

export interface TextIndex {
  root: Element;
  text: string;
  segments: readonly TextSegment[];
  version: number;
}
```

---

## Appendix B — Example controller skeleton

```ts
export class FindController {
  private state: FindState = createInitialState();
  private index: TextIndex | null = null;
  private indexDirty = true;
  private version = 0;

  constructor(
    private readonly deps: {
      root: Element;
      indexer: TextIndexer;
      mapper: RangeMapper;
      highlighter: HighlightManager;
      search: typeof search;
    },
  ) {}

  open(): void {
    this.state = { ...this.state, open: true };
    // notify UI
  }

  close(): void {
    this.deps.highlighter.clear();
    this.state = createInitialState();
    // cleanup happens at feature host boundary
  }

  setQuery(query: string): void {
    this.state = {
      ...this.state,
      query,
      error: null,
      currentIndex: 0,
    };

    // debounce + execute search
  }
}
```

This is a shape example, not a requirement to copy verbatim.

---

## Appendix C — Minimum acceptance test matrix

| Scenario                        | Expected                           |
| ------------------------------- | ---------------------------------- |
| open widget                     | input is focused                   |
| close via X                     | widget removed, highlights cleared |
| close via Escape                | same result as X                   |
| query empty                     | zero matches                       |
| query literal                   | exact match count                  |
| query regex invalid             | typed error, no stale highlight    |
| whole-word                      | substrings rejected                |
| DOM changes after search        | stale result not applied           |
| repeated query with stable DOM  | index reused                       |
| match starts in first text node | correct range                      |
| match ends in last text node    | correct range                      |
| mapping failure                 | no fake range created              |
| next at last match              | wraps to first                     |
| previous at first match         | wraps to last                      |
| unmount                         | observer/highlights cleaned up     |
| CI                              | tests/checks/build all run         |

---

## Appendix D — Change classification guidance

Use these conventional commit categories where practical:

```text
refactor(find): ...
fix(find): ...
perf(find): ...
test(find): ...
ci: ...
docs: ...
```

Do not use `feat:` for pure refactors.

---

## Appendix E — Review priority

If implementation time is limited, prioritize in this order:

```text
P0
- FindController extraction
- TextIndex correctness
- RangeMapper strictness
- close lifecycle correctness
- integration tests
- CI tests

P1
- index caching
- mutation invalidation
- keyboard separation
- React state/lifecycle cleanup

P2
- binary-search mapping
- regex worker
- deeper Unicode word semantics
- optional lazy loading
```

The P0 items establish the architecture. P1 improves maintainability and performance. P2 should be driven by measured need.

---

## End of document
