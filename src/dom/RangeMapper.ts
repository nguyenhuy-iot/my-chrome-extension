import type { TextSegment } from "./DomTextIndexer";

export interface MatchResult {
  start: number;
  end: number;
  text: string;
}

export class RangeMapper {
  public static mapMatchToRange(
    match: MatchResult,
    segments: TextSegment[],
  ): Range {
    const startSegment =
      segments.find((s) => match.start >= s.start && match.start < s.end) ||
      segments[0];
    const endSegment =
      segments.find((s) => match.end > s.start && match.end <= s.end) ||
      segments[segments.length - 1];

    const range = document.createRange();
    range.setStart(startSegment.node, match.start - startSegment.start);
    range.setEnd(endSegment.node, match.end - endSegment.start);

    return range;
  }
}
