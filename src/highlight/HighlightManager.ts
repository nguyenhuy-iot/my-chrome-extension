export class HighlightManager {
  private static readonly MATCH_HIGHLIGHT = "myext-find-match";
  private static readonly ACTIVE_HIGHLIGHT = "myext-find-active-match";

  public static updateHighlights(ranges: Range[], activeRange: Range | null) {
    this.clear();

    if (ranges.length > 0) {
      const matchHighlight = new Highlight(...ranges);
      CSS.highlights.set(this.MATCH_HIGHLIGHT, matchHighlight);
    }

    if (activeRange) {
      const activeHighlight = new Highlight(activeRange);
      CSS.highlights.set(this.ACTIVE_HIGHLIGHT, activeHighlight);
    }
  }

  public static clear() {
    CSS.highlights.delete(this.MATCH_HIGHLIGHT);
    CSS.highlights.delete(this.ACTIVE_HIGHLIGHT);
  }
}
