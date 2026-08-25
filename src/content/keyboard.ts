import { FindWidgetElement } from "../find/FindWidgetShadow";

export class KeyboardManager {
  private static widget: FindWidgetElement | null = null;
  private static isOpen = false;

  public static init() {
    window.addEventListener("keydown", this.handleKeyDown, { capture: true });
  }

  private static handleKeyDown = (event: KeyboardEvent) => {
    // Detect Ctrl+Shift+F or Cmd+Shift+F
    if (
      (event.ctrlKey || event.metaKey) &&
      event.shiftKey &&
      event.key.toLowerCase() === "f"
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.toggleWidget();
      return;
    }

    // Close on Escape
    if (this.isOpen && event.key === "Escape") {
      this.closeWidget();
    }
  };

  private static toggleWidget() {
    if (this.isOpen) {
      this.closeWidget();
    } else {
      this.openWidget();
    }
  }

  private static openWidget() {
    if (!this.widget) {
      this.widget = document.createElement(
        "myext-find-widget",
      ) as FindWidgetElement;
      this.widget.addEventListener("close", () => {
        this.closeWidget();
      });
    }
    document.body.appendChild(this.widget);
    this.isOpen = true;

    // Focus the input inside shadow DOM
    const input = this.widget.shadowRoot?.querySelector("input");
    if (input) {
      input.focus();
      input.select();
    }
  }

  private static closeWidget() {
    if (this.widget && this.widget.parentElement) {
      this.widget.parentElement.removeChild(this.widget);
    }
    this.isOpen = false;
  }
}
