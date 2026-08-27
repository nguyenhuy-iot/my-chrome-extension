import { describe, it, expect, beforeEach } from "vitest";
import { TextIndexer } from "./TextIndexer";
import { JSDOM } from "jsdom";

describe("TextIndexer", () => {
  let dom: JSDOM;
  let document: Document;

  beforeEach(() => {
    dom = new JSDOM("<!DOCTYPE html><html><body><div id='root'></div></body></html>");
    document = dom.window.document;
    // Mock global document
    (global as any).document = document;
    (global as any).NodeFilter = dom.window.NodeFilter;
    (global as any).Text = dom.window.Text;
    (global as any).Element = dom.window.Element;
    (global as any).Node = dom.window.Node; // Cần Node cho instanceof
  });

  it("should build index with block separation", () => {
    const root = document.getElementById("root")!;
    root.innerHTML = "<div>Hello</div><div>World</div>";
    const indexer = new TextIndexer(root, () => {});
    const index = indexer.getIndex();

    // Expected: "Hello World"
    expect(index.text).toBe("Hello World");
    expect(index.segments).toHaveLength(2);
    expect(index.segments[0].textStart).toBe(0);
    expect(index.segments[0].textEnd).toBe(5);
    expect(index.segments[1].textStart).toBe(6);
    expect(index.segments[1].textEnd).toBe(11);
  });

  it("should detect match crossing separator", () => {
    const root = document.getElementById("root")!;
    root.innerHTML = "<div>Hello</div><div>World</div>";
    const indexer = new TextIndexer(root, () => {});
    const index = indexer.getIndex();

    // "Hello World"
    // Match "lo Wo" (index 3 to 8)
    const text = index.text;
    const match = text.substring(3, 8);
    expect(match).toBe("lo Wo");
  });
});
