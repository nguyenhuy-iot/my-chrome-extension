export class LifecycleManager {
  private static observer: MutationObserver | null = null;
  private static debounceTimer: ReturnType<typeof setTimeout>;

  public static scrollToMatch(range: Range) {
    range.startContainer.parentElement?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  public static observeChanges(callback: () => void) {
    this.observer = new MutationObserver(() => {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(callback, 300);
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  public static cleanup() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    clearTimeout(this.debounceTimer);
  }
}
