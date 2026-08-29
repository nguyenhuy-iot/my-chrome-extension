import { initHelloFeature } from "../features/hello";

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
  initHelloFeature(document.body);
  console.log("[myext] Hello feature initialized");
} catch (error) {
  console.error("[myext] Hello feature initialization failed", error);
}
