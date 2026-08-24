import { describe, it, expect } from "vitest";
import { SearchEngine } from "./SearchEngine";
import type { MatchResult } from "./types";

describe("SearchEngine", () => {
  it("should find literal matches (case-insensitive)", () => {
    const text = "Hello World, hello world";
    const result = SearchEngine.search(text, "hello", {
      caseSensitive: false,
      wholeWord: false,
      regex: false,
    });
    expect(Array.isArray(result)).toBe(true);
    const matches = result as MatchResult[];
    expect(matches).toHaveLength(2);
    expect(matches[0]).toEqual({ start: 0, end: 5, text: "Hello" });
    expect(matches[1]).toEqual({ start: 13, end: 18, text: "hello" });
  });

  it("should respect case sensitivity", () => {
    const text = "Hello World";
    const result = SearchEngine.search(text, "hello", {
      caseSensitive: true,
      wholeWord: false,
      regex: false,
    });
    expect(result).toEqual([]);
  });

  it("should respect whole word option", () => {
    const text = "Hello world, helloworld";
    const result = SearchEngine.search(text, "hello", {
      caseSensitive: false,
      wholeWord: true,
      regex: false,
    });
    expect(Array.isArray(result)).toBe(true);
    const matches = result as MatchResult[];
    expect(matches).toHaveLength(1);
    expect(matches[0]).toEqual({ start: 0, end: 5, text: "Hello" });
  });

  it("should handle regex search", () => {
    const text = "User1: 123, User2: 456";
    const result = SearchEngine.search(text, "\\d+", {
      caseSensitive: false,
      wholeWord: false,
      regex: true,
    });
    expect(Array.isArray(result)).toBe(true);
    const matches = result as MatchResult[];
    // Should match '1', '123', '2', '456'
    expect(matches).toHaveLength(4);
    expect(matches[0]).toEqual({ start: 4, end: 5, text: "1" });
    expect(matches[1]).toEqual({ start: 7, end: 10, text: "123" });
    expect(matches[2]).toEqual({ start: 16, end: 17, text: "2" });
    expect(matches[3]).toEqual({ start: 19, end: 22, text: "456" });
  });

  it("should return error for invalid regex", () => {
    const text = "Hello World";
    const result = SearchEngine.search(text, "[", {
      caseSensitive: false,
      wholeWord: false,
      regex: true,
    });
    expect(result).toEqual({ error: "Invalid Regex" });
  });

  it("should handle zero-length matches safely", () => {
    const text = "Hello";
    const result = SearchEngine.search(text, "\\b", {
      caseSensitive: false,
      wholeWord: false,
      regex: true,
    });
    expect(Array.isArray(result)).toBe(true);
    const matches = result as MatchResult[];
    expect(matches.length).toBeGreaterThan(0);
  });
});
