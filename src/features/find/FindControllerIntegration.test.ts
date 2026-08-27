import { describe, it, expect, beforeEach, vi } from "vitest";
import { FindController } from "./FindController";
import { TextIndexer } from "./dom/TextIndexer";
import { DOMRangeMapper } from "./dom/RangeMapper";
import { JSDOM } from "jsdom";

class MockHighlightManager {
  clear = vi.fn();
  show = vi.fn();
}

describe("FindController Integration", () => {
  let dom: JSDOM;
  let document: Document;
  let controller: FindController;
  let mockHighlighter: MockHighlightManager;

  beforeEach(() => {
    dom = new JSDOM(
      "<!DOCTYPE html><html><body><div>Hello World</div></body></html>",
    );
    document = dom.window.document;
    globalThis.document = document;
    globalThis.NodeFilter = dom.window.NodeFilter;
    globalThis.Text = dom.window.Text;
    globalThis.Element = dom.window.Element;
    globalThis.Range = dom.window.Range;

    mockHighlighter = new MockHighlightManager();
    controller = new FindController(
      new TextIndexer(document.body, () => {}),
      new DOMRangeMapper(),
      mockHighlighter,
    );
  });

  it("should update highlights on search", () => {
    controller.open();
    controller.setQuery("Hello");

    expect(mockHighlighter.show).toHaveBeenCalled();
    const ranges = vi.mocked(mockHighlighter.show).mock.calls[0]?.[0];
    expect(ranges).toHaveLength(1);
  });
});
