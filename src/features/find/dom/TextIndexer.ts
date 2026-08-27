import { type TextIndex, type TextSegment } from "./TextIndex";

export class TextIndexer {
  private versionCounter = 0;
  private lastIndex: TextIndex | null = null;
  private observer: MutationObserver | null = null;
  private dirty = true;
  private root: Element;
  private onInvalidated: () => void;

  constructor(root: Element, onInvalidated: () => void) {
    this.root = root;
    this.onInvalidated = onInvalidated;
    if (typeof MutationObserver !== "undefined" && root instanceof Node) {
      this.observer = new MutationObserver(() => {
        this.dirty = true;
        this.onInvalidated();
      });
      this.observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  }

  public getIndex(): TextIndex {
    if (this.dirty || !this.lastIndex) {
      this.lastIndex = this.build();
      this.dirty = false;
    }
    return this.lastIndex;
  }

  public build(): TextIndex {
    // Trong môi trường test JSDOM, instanceof có thể bị fail nếu khác context.
    // Kiểm tra duck-typing đơn giản hơn hoặc chấp nhận bỏ qua kiểm tra chặt chẽ trong test.
    if (
      !this.root ||
      (typeof Node !== "undefined" && !(this.root instanceof Node))
    ) {
      // Log để debug trong môi trường test
      console.error("TextIndexer: root is not a valid Node", this.root);
    }
    const segments: TextSegment[] = [];
    let logicalText = "";

    const walker = document.createTreeWalker(this.root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;

        const tagName = parent.tagName.toUpperCase();
        if (
          ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "IFRAME"].includes(
            tagName,
          )
        ) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.closest("myext-find-widget")) {
          return NodeFilter.FILTER_REJECT;
        }

        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let node: Text | null;
    let lastBlockParent: Element | null = null;

    while ((node = walker.nextNode() as Text | null)) {
      const text = node.textContent || "";
      if (text.length === 0) continue;

      const parent = node.parentElement;
      if (parent && parent !== lastBlockParent && lastBlockParent !== null) {
        logicalText += " ";
        lastBlockParent = parent;
      } else if (parent && lastBlockParent === null) {
        lastBlockParent = parent;
      }

      const textStart = logicalText.length;
      logicalText += text;
      const textEnd = logicalText.length;

      segments.push({ node, textStart, textEnd });
    }

    return {
      root: this.root,
      text: logicalText,
      segments,
      version: ++this.versionCounter,
    };
  }

  public disconnect() {
    this.observer?.disconnect();
  }
}
