export interface TextSegment {
  node: Text;
  text: string;
  start: number; // Offset in logical text
  end: number; // Offset in logical text
}

export class DomTextIndexer {
  public static getLogicalText(root: HTMLElement): {
    logicalText: string;
    segments: TextSegment[];
  } {
    const segments: TextSegment[] = [];
    let logicalText = "";

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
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

        // Skip shadow DOM roots if they contain our widget
        if (parent.closest("myext-find-widget")) {
          return NodeFilter.FILTER_REJECT;
        }

        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let node: Text | null;
    while ((node = walker.nextNode() as Text | null)) {
      const text = node.textContent || "";
      if (!text.trim()) continue; // Skip whitespace-only nodes for simplicity, or handle based on needs

      const start = logicalText.length;
      logicalText += text;
      const end = logicalText.length;

      segments.push({ node, text, start, end });
    }

    return { logicalText, segments };
  }
}
