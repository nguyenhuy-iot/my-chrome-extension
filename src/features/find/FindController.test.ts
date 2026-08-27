import { describe, it, expect, beforeEach, vi } from "vitest";
import { FindController } from "./FindController";
import { TextIndexer } from "./dom/TextIndexer";
import { DOMRangeMapper } from "./dom/RangeMapper";
import { JSDOM } from "jsdom";

describe("FindController", () => {
  let dom: JSDOM;
  let document: Document;
  let controller: FindController;

  beforeEach(() => {
    dom = new JSDOM("<!DOCTYPE html><html><body><div>Hello</div></body></html>");
    document = dom.window.document;
    (global as any).document = document;
    (global as any).NodeFilter = dom.window.NodeFilter;
    (global as any).Text = dom.window.Text;
    (global as any).Element = dom.window.Element;

    controller = new FindController(
      document.body,
      new TextIndexer(),
      new DOMRangeMapper()
    );
  });

  it("should open and close", () => {
    controller.open();
    expect(controller.getState().open).toBe(true);
    controller.close();
    expect(controller.getState().open).toBe(false);
  });

  it("should search", () => {
    controller.open();
    controller.setQuery("Hello");
    const state = controller.getState();
    expect(state.matches).toHaveLength(1);
    expect(state.matches[0].text).toBe("Hello");
  });
});
