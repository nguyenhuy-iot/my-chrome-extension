import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TextIndexer } from "./dom/TextIndexer";
import { DOMRangeMapper } from "./dom/RangeMapper";
import { DOMHighlightManager } from "./dom/highlight/HighlightManager";
import { FindController } from "./FindController";
import { FindWidget } from "./ui/FindWidget";
import styleText from "./ui/find-widget.css?inline";

export function initFindFeature(root: Element) {
  console.log("[myext] Creating find feature", {
    root: root.tagName,
    childCount: root.childElementCount,
  });
  const indexer = new TextIndexer(root, () => {});
  const controller = new FindController(
    indexer,
    new DOMRangeMapper(),
    new DOMHighlightManager(),
  );

  const widget = document.createElement("div");
  widget.className = "myext-find-widget-host";
  const style = document.createElement("style");
  style.textContent = styleText;
  widget.appendChild(style);
  const container = document.createElement("div");
  widget.appendChild(container);
  const reactRoot: Root = createRoot(container);
  reactRoot.render(createElement(FindWidget, { controller }));

  controller.subscribe(() => {
    const state = controller.getState();
    console.log("[myext] Find state changed", {
      open: state.open,
      queryLength: state.query.length,
      matches: state.matches.length,
      status: state.status,
      error: state.error,
    });

    if (state.open) {
      if (!widget.parentElement) {
        document.body.appendChild(widget);
        console.log("[myext] Find widget attached to document.body");
      }
    } else {
      if (widget.parentElement) {
        widget.parentElement.removeChild(widget);
        console.log("[myext] Find widget detached");
      }
    }
  });

  return controller;
}
