import type { MatchResult, SearchOptions } from "./types";

export class SearchEngine {
  public static search(
    text: string,
    query: string,
    options: SearchOptions,
  ): MatchResult[] | { error: string } {
    if (!query) return [];

    try {
      if (options.regex) {
        return this.searchRegex(text, query, options);
      } else {
        return this.searchLiteral(text, query, options);
      }
    } catch {
      return { error: "Invalid Regex" };
    }
  }
  // ... rest of the methods

  private static searchLiteral(
    text: string,
    query: string,
    options: SearchOptions,
  ): MatchResult[] {
    let pattern = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (options.wholeWord) {
      pattern = `\\b${pattern}\\b`;
    }

    const flags = options.caseSensitive ? "g" : "gi";
    const regex = new RegExp(pattern, flags);

    return this.findMatches(text, regex);
  }

  private static searchRegex(
    text: string,
    query: string,
    options: SearchOptions,
  ): MatchResult[] {
    const flags = options.caseSensitive ? "g" : "gi";
    const regex = new RegExp(query, flags);
    return this.findMatches(text, regex);
  }

  private static findMatches(text: string, regex: RegExp): MatchResult[] {
    const matches: MatchResult[] = [];
    let match;

    // Reset regex state
    regex.lastIndex = 0;

    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;

      matches.push({
        start,
        end,
        text: match[0],
      });

      // Avoid infinite loop for zero-length matches
      if (match.index === regex.lastIndex) {
        regex.lastIndex++;
      }
    }

    return matches;
  }
}
