import "@testing-library/jest-dom/vitest";

// Mock CSS.highlights
interface HighlightMock {
  ranges: Range[];
  priority?: number;
  type?: string;
  add(range: Range): void;
  clear(): void;
  delete(range: Range): void;
  forEach(
    callback: (value: Range, key: Range, parent: HighlightMock) => void,
  ): void;
  has(range: Range): boolean;
  size: number;
  entries(): IterableIterator<[Range, Range]>;
  keys(): IterableIterator<Range>;
  values(): IterableIterator<Range>;
  [Symbol.iterator](): IterableIterator<[Range, Range]>;
  [Symbol.toStringTag]: string;
}

type TestWindow = Window & {
  CSS: { highlights: Map<string, HighlightMock> };
  Highlight: typeof window.Highlight;
};

const testWindow = window as unknown as TestWindow;

if (!window.CSS) {
  testWindow.CSS = { highlights: new Map() };
}

// Minimal Highlight mock
window.Highlight = class implements HighlightMock {
  ranges: Range[] = [];
  constructor(...ranges: Range[]) {
    this.ranges = ranges;
  }

  get priority() {
    return 0;
  }
  get type() {
    return "highlight";
  }
  add(range: Range): void {
    this.ranges.push(range);
  }
  clear(): void {
    this.ranges = [];
  }
  delete(range: Range): void {
    this.ranges = this.ranges.filter((r) => r !== range);
  }
  forEach(
    callback: (value: Range, key: Range, parent: HighlightMock) => void,
  ): void {
    this.ranges.forEach((r) => callback(r, r, this));
  }
  has(range: Range): boolean {
    return this.ranges.includes(range);
  }
  get size() {
    return this.ranges.length;
  }
  entries(): IterableIterator<[Range, Range]> {
    return undefined as unknown as IterableIterator<[Range, Range]>;
  }
  keys(): IterableIterator<Range> {
    return undefined as unknown as IterableIterator<Range>;
  }
  values(): IterableIterator<Range> {
    return undefined as unknown as IterableIterator<Range>;
  }
  [Symbol.iterator](): IterableIterator<[Range, Range]> {
    return undefined as unknown as IterableIterator<[Range, Range]>;
  }
  [Symbol.toStringTag]: string = "Highlight";
} as unknown as TestWindow["Highlight"];

testWindow.CSS.highlights = new Map();

// Mock Range.prototype.getBoundingClientRect
Range.prototype.getBoundingClientRect = function (): DOMRect {
  return {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
};
