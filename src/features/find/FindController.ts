import { type TextMatch, type SearchError, type SearchOptions, DEFAULT_SEARCH_OPTIONS } from "./domain/types";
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
  private index: TextIndex | null = null;

  constructor(
    private root: Element,
    private indexer: TextIndexer,
    private mapper: RangeMapper,
    private highlighter: HighlightManager,
  ) {}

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
    this.state = { ...this.state, open: true };
    this.notify();
    this.runSearch();
  }

  close() {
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
    this.state = { ...this.state, query };
    this.runSearch();
  }

  private runSearch() {
    const index = this.indexer.getIndex();

    if (!this.state.query) {
      this.state = { ...this.state, matches: [], currentIndex: 0, error: null, status: "idle" };
      this.highlighter.clear();
      this.notify();
      return;
    }

    this.state = { ...this.state, status: "searching" };
    this.notify();

    const result = search(index.text, this.state.query, this.state.options);

    if (result.ok) {
      this.state = { 
        ...this.state, 
        matches: result.matches, 
        currentIndex: result.matches.length > 0 ? 0 : 0, 
        error: null, 
        status: "ready" 
      };

      this.updateHighlights(index);
    } else {
      this.state = { ...this.state, matches: [], currentIndex: 0, error: result.error, status: "ready" };
      this.highlighter.clear();
    }
    this.notify();
  }

  private updateHighlights(index: TextIndex) {
    const ranges = this.state.matches
      .map((m) => this.mapper.toRange(index, m))
      .filter((r): r is Range => r !== null);
      
    this.highlighter.show(ranges, this.state.currentIndex);
  }

  next() {
    if (this.state.matches.length === 0) return;
    const currentIndex = (this.state.currentIndex + 1) % this.state.matches.length;
    this.state = { ...this.state, currentIndex };
    this.updateHighlights(this.indexer.getIndex());
    this.notify();
  }

  previous() {
    if (this.state.matches.length === 0) return;
    const currentIndex = (this.state.currentIndex - 1 + this.state.matches.length) % this.state.matches.length;
    this.state = { ...this.state, currentIndex };
    this.updateHighlights(this.indexer.getIndex());
    this.notify();
  }
}
