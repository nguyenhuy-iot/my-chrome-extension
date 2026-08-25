import { createRoot, type Root } from "react-dom/client";
import { FindWidget } from "./FindWidget";
import { DomTextIndexer } from "../dom/DomTextIndexer";
import { SearchEngine } from "../search/SearchEngine";
import { RangeMapper } from "../dom/RangeMapper";
import { HighlightManager } from "../highlight/HighlightManager";
import styleText from "./find-widget.css?inline";

export class FindWidgetElement extends HTMLElement {
  private shadow: ShadowRoot;
  private root: Root | null = null;
  private currentQuery: string = "";
  private currentMatches: Range[] = [];
  private currentIndex: number = 0;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });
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

  connectedCallback() {
    const style = document.createElement("style");
    style.textContent = styleText;
    this.shadow.appendChild(style);
    const container = document.createElement("div");
    this.shadow.appendChild(container);

    this.root = createRoot(container);
    this.render();
  }

  private render() {
    this.root?.render(
      <FindWidget
        onClose={() => {
          HighlightManager.clear();
          this.dispatchEvent(
            new CustomEvent("close", { bubbles: true, composed: true }),
          );
        }}
        onSearch={(newQuery) => {
          if (!newQuery) {
            this.currentQuery = "";
            this.currentMatches = [];
            this.currentIndex = 0;
            HighlightManager.clear();
            this.render();
            return;
          }

          if (newQuery === this.currentQuery) return;

          this.currentQuery = newQuery;
          const { logicalText, segments } = DomTextIndexer.getLogicalText(
            document.body,
          );
          const results = SearchEngine.search(logicalText, newQuery, {
            regex: false,
            caseSensitive: false,
            wholeWord: false,
          });

          if (Array.isArray(results) && results.length > 0) {
            this.currentMatches = results.map((m) =>
              RangeMapper.mapMatchToRange(m, segments),
            );
            this.currentIndex = 0;
            HighlightManager.updateHighlights(
              this.currentMatches,
              this.currentMatches[0],
            );
          } else {
            this.currentMatches = [];
            this.currentIndex = 0;
            HighlightManager.clear();
          }
          this.render();
        }}
        onNext={() => {
          if (this.currentMatches.length === 0) return;
          this.currentIndex =
            (this.currentIndex + 1) % this.currentMatches.length;
          HighlightManager.updateHighlights(
            this.currentMatches,
            this.currentMatches[this.currentIndex],
          );
          (
            this.currentMatches[this.currentIndex].startContainer as Element
          ).parentElement?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
          this.render();
        }}
        onPrev={() => {
          if (this.currentMatches.length === 0) return;
          this.currentIndex =
            (this.currentIndex - 1 + this.currentMatches.length) %
            this.currentMatches.length;
          HighlightManager.updateHighlights(
            this.currentMatches,
            this.currentMatches[this.currentIndex],
          );
          (
            this.currentMatches[this.currentIndex].startContainer as Element
          ).parentElement?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
          this.render();
        }}
        matchCount={this.currentMatches.length}
        currentIndex={this.currentIndex}
      />,
    );
  }

  disconnectedCallback() {
    HighlightManager.clear();
    if (this.root) {
      this.root.unmount();
      this.root = null;
    }
  }
}

customElements.define("myext-find-widget", FindWidgetElement);
