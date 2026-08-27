import { createRoot, type Root } from "react-dom/client";
import { FindWidget } from "./ui/FindWidget";
import { type FindController } from "./FindController";
import styleText from "./ui/find-widget.css?inline";

export class FindWidgetElement extends HTMLElement {
  private shadow: ShadowRoot;
  private root: Root | null = null;
  private controller: FindController | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });
  }

  setController(controller: FindController) {
    this.controller = controller;
  }

  connectedCallback() {
    if (!this.controller) return;

    const style = document.createElement("style");
    style.textContent = styleText;
    this.shadow.appendChild(style);
    
    const container = document.createElement("div");
    this.shadow.appendChild(container);

    this.root = createRoot(container);
    this.root.render(<FindWidget controller={this.controller} />);
  }

  disconnectedCallback() {
    if (this.root) {
      this.root.unmount();
      this.root = null;
    }
  }
}

if (!customElements.get("myext-find-widget")) {
  customElements.define("myext-find-widget", FindWidgetElement);
}
