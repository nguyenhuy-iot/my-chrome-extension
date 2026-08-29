import { describe, it, expect } from "vitest";
import { initHelloFeature } from "./index";

describe("hello feature", () => {
  it("should create a hello marker on the page", () => {
    document.body.innerHTML = "";

    const marker = initHelloFeature(document.body);

    expect(marker).not.toBeNull();
    expect(marker.textContent).toContain("Hello");
    expect(document.body.querySelector("#myext-hello-marker")).not.toBeNull();
  });
});
