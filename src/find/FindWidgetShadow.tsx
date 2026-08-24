import { createRoot } from "react-dom/client";
import { FindWidget } from "./FindWidget";
import styleText from "./find-widget.css?inline";

export class FindWidgetElement extends HTMLElement {
  private shadow: ShadowRoot;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    const style = document.createElement("style");
    style.textContent = styleText;
    this.shadow.appendChild(style);

    const container = document.createElement("div");
    this.shadow.appendChild(container);

    const root = createRoot(container);
    root.render(<FindWidget />);
  }
}

customElements.define("myext-find-widget", FindWidgetElement);
