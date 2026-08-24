export interface SearchOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}

export interface MatchResult {
  start: number; // Index in logical text
  end: number; // Index in logical text
  text: string; // Matched text
}
