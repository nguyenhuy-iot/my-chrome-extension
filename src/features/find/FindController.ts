import {
  type TextMatch,
  type SearchError,
  type SearchOptions,
  DEFAULT_SEARCH_OPTIONS,
} from "./domain/types";
import { type TextIndex } from "./dom/TextIndex";
import { type TextIndexer } from "./dom/TextIndexer";
import { type RangeMapper } from "./dom/RangeMapper";
import { type HighlightManager } from "./dom/highlight/HighlightManager";
import { search } from "./domain/search";

export interface FindState {
  open: boolean;
  query: string;
  options: SearchOptions;
  matches: readonly TextMatch[];
  currentIndex: number;
  error: SearchError | null;
  status: "idle" | "searching" | "ready";
}

export class FindController {
  private state: FindState = {
    open: false,
    query: "",
    options: { ...DEFAULT_SEARCH_OPTIONS },
    matches: [],
    currentIndex: 0,
    error: null,
    status: "idle",
  };

  private listeners = new Set<() => void>();
  private indexer: TextIndexer;
  private mapper: RangeMapper;
  private highlighter: HighlightManager;

  constructor(
    indexer: TextIndexer,
    mapper: RangeMapper,
    highlighter: HighlightManager,
  ) {
    this.indexer = indexer;
    this.mapper = mapper;
    this.highlighter = highlighter;
  }

  getState(): FindState {
    return { ...this.state };
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  open() {
    console.log("[myext] FindController.open");
    this.state = { ...this.state, open: true };
    this.notify();
    this.runSearch();
  }

  close() {
    console.log("[myext] FindController.close");
    this.state = {
      ...this.state,
      open: false,
      query: "",
      matches: [],
      currentIndex: 0,
      error: null,
      status: "idle",
    };
    this.highlighter.clear();
    this.notify();
  }

  setQuery(query: string) {
    console.log("[myext] FindController.setQuery", {
      queryLength: query.length,
    });
    this.state = { ...this.state, query };
    this.runSearch();
  }

  private runSearch() {
    const index = this.indexer.getIndex();

    if (!this.state.query) {
      this.state = {
        ...this.state,
        matches: [],
        currentIndex: 0,
        error: null,
        status: "idle",
      };
      this.highlighter.clear();
      this.notify();
      return;
    }

    this.state = { ...this.state, status: "searching" };
    this.notify();

    const result = search(index.text, this.state.query, this.state.options);

    if (result.ok) {
      console.log("[myext] Search completed", {
        indexedTextLength: index.text.length,
        matches: result.matches.length,
      });
      this.state = {
        ...this.state,
        matches: result.matches,
        currentIndex: result.matches.length > 0 ? 0 : 0,
        error: null,
        status: "ready",
      };

      this.updateHighlights(index);
    } else {
      console.warn("[myext] Search failed", result.error);
      this.state = {
        ...this.state,
        matches: [],
        currentIndex: 0,
        error: result.error,
        status: "ready",
      };
      this.highlighter.clear();
    }
    this.notify();
  }

  private updateHighlights(index: TextIndex) {
    const mappedMatches = this.state.matches.map((match) => ({
      match,
      range: this.mapper.toRange(index, match),
    }));
    const ranges = mappedMatches
      .map(({ range }) => range)
      .filter((r): r is Range => r !== null);
    const activeRange = mappedMatches[this.state.currentIndex]?.range ?? null;
    const activeIndex = activeRange ? ranges.indexOf(activeRange) : -1;

    console.log("[myext] Highlight ranges mapped", {
      requestedMatches: this.state.matches.length,
      mappedRanges: ranges.length,
      currentMatch: this.state.matches[this.state.currentIndex]?.text,
      activeRangeText: activeRange?.toString(),
    });

    this.highlighter.show(ranges, activeIndex >= 0 ? activeIndex : null);
  }

  private scrollToCurrentMatch(index: TextIndex) {
    const match = this.state.matches[this.state.currentIndex];
    if (!match) return;

    const range = this.mapper.toRange(index, match);
    const element = range?.startContainer.parentElement;
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  next() {
    if (this.state.matches.length === 0) return;
    const currentIndex =
      (this.state.currentIndex + 1) % this.state.matches.length;
    this.state = { ...this.state, currentIndex };
    const index = this.indexer.getIndex();
    this.updateHighlights(index);
    this.scrollToCurrentMatch(index);
    this.notify();
  }

  previous() {
    if (this.state.matches.length === 0) return;
    const currentIndex =
      (this.state.currentIndex - 1 + this.state.matches.length) %
      this.state.matches.length;
    this.state = { ...this.state, currentIndex };
    const index = this.indexer.getIndex();
    this.updateHighlights(index);
    this.scrollToCurrentMatch(index);
    this.notify();
  }
}
