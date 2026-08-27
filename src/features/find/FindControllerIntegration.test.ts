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
    dom = new JSDOM("<!DOCTYPE html><html><body><div>Hello World</div></body></html>");
    document = dom.window.document;
    (global as any).document = document;
    (global as any).NodeFilter = dom.window.NodeFilter;
    (global as any).Text = dom.window.Text;
    (global as any).Element = dom.window.Element;
    (global as any).Range = dom.window.Range;

    mockHighlighter = new MockHighlightManager();
    controller = new FindController(
      document.body,
      new TextIndexer(),
      new DOMRangeMapper(),
      mockHighlighter
    );
  });

  it("should update highlights on search", () => {
    controller.open();
    controller.setQuery("Hello");
    
    expect(mockHighlighter.show).toHaveBeenCalled();
    const ranges = (mockHighlighter.show as any).mock.calls[0][0];
    expect(ranges).toHaveLength(1);
  });
});
