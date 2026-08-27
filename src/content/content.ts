import { initFindFeature } from "../features/find";
import { createShortcutManager } from "../features/find/shortcuts";

console.log("[myext] Content script loaded", {
  url: window.location.href,
  readyState: document.readyState,
});

void chrome.runtime
  .sendMessage({ type: "CONTENT_SCRIPT_LOADED", url: window.location.href })
  .catch((error: unknown) => {
    console.error("[myext] Content script handshake failed", error);
  });

try {
  const controller = initFindFeature(document.body);
  createShortcutManager(controller).start();
  console.log("[myext] Find feature initialized");
} catch (error) {
  console.error("[myext] Find feature initialization failed", error);
}
