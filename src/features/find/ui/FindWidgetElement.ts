import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { FindWidget } from "./FindWidget";
import { type FindController } from "../FindController";
import styleText from "./find-widget.css?inline";

export class FindWidgetElement extends HTMLElement {
  private shadow: ShadowRoot;
  private root: Root | null = null;
  private controller: FindController | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });
    this.controller = null;
  }

  setController(controller: FindController) {
    this.controller = controller;
  }

  connectedCallback() {
    console.log("[myext] FindWidgetElement connected");
    if (!this.controller) return;

    const style = document.createElement("style");
    style.textContent = styleText;
    this.shadow.appendChild(style);

    const container = document.createElement("div");
    this.shadow.appendChild(container);

    this.root = createRoot(container);
    this.root.render(
      React.createElement(FindWidget, { controller: this.controller }),
    );
  }

  disconnectedCallback() {
    console.log("[myext] FindWidgetElement disconnected");
    if (this.root) {
      this.root.unmount();
      this.root = null;
    }
  }
}

const customElementRegistry = globalThis.customElements;

if (!customElementRegistry) {
  console.error("[myext] Custom Elements API is unavailable");
} else if (!customElementRegistry.get("myext-find-widget")) {
  customElementRegistry.define("myext-find-widget", FindWidgetElement);
}
