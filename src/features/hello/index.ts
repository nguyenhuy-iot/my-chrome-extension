export function initHelloFeature(root: HTMLElement): HTMLElement {
  const existing = root.querySelector("#myext-hello-marker");
  if (existing instanceof HTMLElement) {
    return existing;
  }

  const marker = document.createElement("div");
  marker.id = "myext-hello-marker";
  marker.textContent = "Hello from my extension";
  marker.style.position = "fixed";
  marker.style.right = "16px";
  marker.style.bottom = "16px";
  marker.style.zIndex = "2147483647";
  marker.style.padding = "8px 12px";
  marker.style.borderRadius = "999px";
  marker.style.background = "#1f2937";
  marker.style.color = "#ffffff";
  marker.style.fontSize = "14px";
  marker.style.fontFamily = "sans-serif";
  marker.style.boxShadow = "0 8px 20px rgba(0,0,0,0.2)";

  root.appendChild(marker);
  return marker;
}
