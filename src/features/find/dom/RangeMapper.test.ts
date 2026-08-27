import { describe, it, expect, beforeEach } from "vitest";
import { DOMRangeMapper } from "./RangeMapper";
import { JSDOM } from "jsdom";
import { TextIndexer } from "./TextIndexer";

describe("RangeMapper", () => {
  let dom: JSDOM;
  let document: Document;

  beforeEach(() => {
    dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
    document = dom.window.document;
    (global as any).document = document;
    (global as any).NodeFilter = dom.window.NodeFilter;
    (global as any).Text = dom.window.Text;
    (global as any).Element = dom.window.Element;
    (global as any).Range = dom.window.Range;
  });

  it("should map match to range", () => {
    document.body.innerHTML = "<div>Hello</div>";
    const textNode = document.body.firstChild!.firstChild as Text;
    const indexer = new TextIndexer();
    const index = indexer.build(document.body);
    const mapper = new DOMRangeMapper();

    const match = { start: 0, end: 5, text: "Hello" };
    const range = mapper.toRange(index, match);

    expect(range).not.toBeNull();
    expect(range!.startContainer).toBe(textNode);
    expect(range!.startOffset).toBe(0);
    expect(range!.endOffset).toBe(5);
  });
});
