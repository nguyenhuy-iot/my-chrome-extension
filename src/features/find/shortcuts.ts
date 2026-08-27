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
      if (controller.getState().open) {
        controller.close();
      } else {
        controller.open();
      }
      return;
    }

    if (controller.getState().open && event.key === "Escape") {
      controller.close();
    }
  };

  return {
    start: () => window.addEventListener("keydown", handleKeyDown, { capture: true }),
    stop: () => window.removeEventListener("keydown", handleKeyDown, { capture: true }),
  };
}
