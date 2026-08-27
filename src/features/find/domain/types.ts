export interface SearchOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}

export const DEFAULT_SEARCH_OPTIONS: SearchOptions = {
  caseSensitive: false,
  wholeWord: false,
  regex: false,
};

export interface TextMatch {
  start: number;
  end: number;
  text: string;
}

export interface SearchError {
  code: "INVALID_REGEX" | "QUERY_TOO_LONG";
  message: string;
}

export type SearchResult =
  | {
      ok: true;
      matches: TextMatch[];
    }
  | {
      ok: false;
      error: SearchError;
    };
