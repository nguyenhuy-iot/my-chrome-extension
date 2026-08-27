import { TextIndexer } from "./dom/TextIndexer";
import { DOMRangeMapper } from "./dom/RangeMapper";
import { DOMHighlightManager } from "./dom/highlight/HighlightManager";
import { FindController } from "./FindController";
import { FindWidgetElement } from "./ui/FindWidgetElement";

export function initFindFeature(root: Element) {
  const controller = new FindController(
    root,
    new TextIndexer(),
    new DOMRangeMapper(),
    new DOMHighlightManager()
  );

  const widget = document.createElement("myext-find-widget") as FindWidgetElement;
  widget.setController(controller);

  controller.subscribe(() => {
    if (controller.getState().open) {
      if (!widget.parentElement) {
        document.body.appendChild(widget);
      }
    } else {
      if (widget.parentElement) {
        widget.parentElement.removeChild(widget);
      }
    }
  });

  return controller;
}
