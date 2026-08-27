import { describe, it, expect } from "vitest";
import { search } from "./search";
import { type TextMatch } from "./types";

describe("search domain", () => {
  it("should find literal matches (case-insensitive)", () => {
    const text = "Hello World, hello world";
    const result = search(text, "hello", {
      caseSensitive: false,
      wholeWord: false,
      regex: false,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.matches).toHaveLength(2);
      expect(result.matches[0]).toEqual({ start: 0, end: 5, text: "Hello" });
      expect(result.matches[1]).toEqual({ start: 13, end: 18, text: "hello" });
    }
  });

  it("should respect case sensitivity", () => {
    const text = "Hello World";
    const result = search(text, "hello", {
      caseSensitive: true,
      wholeWord: false,
      regex: false,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.matches).toEqual([]);
    }
  });

  it("should respect whole word option", () => {
    const text = "Hello world, helloworld";
    const result = search(text, "hello", {
      caseSensitive: false,
      wholeWord: true,
      regex: false,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.matches).toHaveLength(1);
      expect(result.matches[0]).toEqual({ start: 0, end: 5, text: "Hello" });
    }
  });

  it("should handle regex search", () => {
    const text = "User1: 123, User2: 456";
    const result = search(text, "\\d+", {
      caseSensitive: false,
      wholeWord: false,
      regex: true,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.matches).toHaveLength(4);
      expect(result.matches[0]).toEqual({ start: 4, end: 5, text: "1" });
      expect(result.matches[1]).toEqual({ start: 7, end: 10, text: "123" });
      expect(result.matches[2]).toEqual({ start: 16, end: 17, text: "2" });
      expect(result.matches[3]).toEqual({ start: 19, end: 22, text: "456" });
    }
  });

  it("should return error for invalid regex", () => {
    const text = "Hello World";
    const result = search(text, "[", {
      caseSensitive: false,
      wholeWord: false,
      regex: true,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_REGEX");
    }
  });

  it("should skip zero-length matches", () => {
    const text = "Hello";
    const result = search(text, "\\b", {
      caseSensitive: false,
      wholeWord: false,
      regex: true,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.matches).toHaveLength(0);
    }
  });
});
