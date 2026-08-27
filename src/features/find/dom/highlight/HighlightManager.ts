export interface HighlightManager {
  clear(): void;
  show(ranges: readonly Range[], activeIndex: number): void;
}

export class DOMHighlightManager implements HighlightManager {
  constructor() {
    this.ensureHighlightStyles();
  }

  private ensureHighlightStyles() {
    if (document.getElementById("myext-highlight-styles")) return;

    const style = document.createElement("style");
    style.id = "myext-highlight-styles";
    style.textContent = `
      ::highlight(myext-find-match) {
        background-color: #ffd60a;
        color: #000000;
      }
      ::highlight(myext-find-active-match) {
        background-color: #f77f00;
        color: #ffffff;
        outline: 1px solid #d62828;
      }
    `;
    document.head.appendChild(style);
  }

  clear(): void {
    // @ts-ignore: CSS Highlight API
    if (CSS.highlights) {
      // @ts-ignore
      CSS.highlights.delete("myext-find-match");
      // @ts-ignore
      CSS.highlights.delete("myext-find-active-match");
    }
  }

  show(ranges: readonly Range[], activeIndex: number): void {
    this.clear();
    
    // @ts-ignore: CSS Highlight API
    if (!CSS.highlights) return;

    const allRanges = Array.from(ranges);
    const activeRange = allRanges[activeIndex];

    // @ts-ignore
    CSS.highlights.set("myext-find-match", new Highlight(...allRanges));
    if (activeRange) {
      // @ts-ignore
      CSS.highlights.set("myext-find-active-match", new Highlight(activeRange));
    }
  }
}
