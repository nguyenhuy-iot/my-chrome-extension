import { type FindController } from "./FindController";

export interface ShortcutManager {
  start(): void;
  stop(): void;
}

export function createShortcutManager(
  controller: FindController,
): ShortcutManager {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (
      (event.ctrlKey || event.metaKey) &&
      event.shiftKey &&
      event.key.toLowerCase() === "f"
    ) {
      event.preventDefault();
      const isOpen = controller.getState().open;
      console.log("[myext] Find shortcut detected", {
        key: event.key,
        isOpen,
      });
      if (isOpen) {
        controller.close();
      } else {
        controller.open();
      }
      return;
    }

    if (controller.getState().open && event.key === "Escape") {
      console.log("[myext] Escape pressed, closing find widget");
      controller.close();
    }
  };

  return {
    start: () => {
      window.addEventListener("keydown", handleKeyDown, { capture: true });
      console.log("[myext] Shortcut listener started");
    },
    stop: () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true }),
  };
}
