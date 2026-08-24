import { describe, it, expect, beforeEach } from "vitest";
import { DomTextIndexer } from "./DomTextIndexer";
import { RangeMapper } from "./RangeMapper";
import type { MatchResult } from "../search/types";

describe("DomIndexer and RangeMapper", () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement("div");
    container.innerHTML = "<div>Hello <strong>world</strong>!</div>";
    document.body.appendChild(container);
  });

  it("should index text nodes correctly", () => {
    const { logicalText, segments } = DomTextIndexer.getLogicalText(container);
    expect(logicalText).toBe("Hello world!");
    // 'Hello ' is one, 'world' is another, '!' is another, actually.
    expect(segments.length).toBeGreaterThan(0);
  });

  it("should map a match to a Range correctly", () => {
    const { segments } = DomTextIndexer.getLogicalText(container);

    // Match "Hello world"
    const match: MatchResult = { start: 0, end: 11, text: "Hello world" };
    const range = RangeMapper.mapMatchToRange(match, segments);

    expect(range.toString()).toBe("Hello world");
  });

  it("should ignore script tags", () => {
    container.innerHTML = 'Hello <script>console.log("world")</script>';
    const { logicalText } = DomTextIndexer.getLogicalText(container);
    expect(logicalText).toBe("Hello ");
  });
});
