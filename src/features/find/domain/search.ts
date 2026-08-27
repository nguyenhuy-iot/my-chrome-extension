import {
  type SearchOptions,
  type SearchResult,
  type TextMatch,
} from "./types";

export function search(
  text: string,
  query: string,
  options: SearchOptions,
): SearchResult {
  if (!query) return { ok: true, matches: [] };

  try {
    const matches = options.regex
      ? findRegexMatches(text, query, options)
      : findLiteralMatches(text, query, options);

    return { ok: true, matches };
  } catch (e) {
    return {
      ok: false,
      error: {
        code: "INVALID_REGEX",
        message: e instanceof Error ? e.message : "Unknown error",
      },
    };
  }
}

function findLiteralMatches(
  text: string,
  query: string,
  options: SearchOptions,
): TextMatch[] {
  let pattern = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (options.wholeWord) {
    pattern = `\\b${pattern}\\b`;
  }

  const flags = options.caseSensitive ? "g" : "gi";
  const regex = new RegExp(pattern, flags);

  return findMatches(text, regex);
}

function findRegexMatches(
  text: string,
  query: string,
  options: SearchOptions,
): TextMatch[] {
  const flags = options.caseSensitive ? "g" : "gi";
  const regex = new RegExp(query, flags);
  return findMatches(text, regex);
}

function findMatches(text: string, regex: RegExp): TextMatch[] {
  const matches: TextMatch[] = [];
  let match;

  // Reset regex state
  regex.lastIndex = 0;

  while ((match = regex.exec(text)) !== null) {
    // Skip zero-length matches as per invariant
    if (match[0].length === 0) {
      if (match.index === regex.lastIndex) {
        regex.lastIndex++;
      }
      continue;
    }

    const start = match.index;
    const end = start + match[0].length;

    matches.push({
      start,
      end,
      text: match[0],
    });

    if (match.index === regex.lastIndex) {
      regex.lastIndex++;
    }
  }

  return matches;
}
