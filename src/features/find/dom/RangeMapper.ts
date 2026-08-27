import { type TextIndex, type TextMatch } from "./TextIndex";

export interface RangeMapper {
  toRange(index: TextIndex, match: TextMatch): Range | null;
}

export class DOMRangeMapper implements RangeMapper {
  toRange(index: TextIndex, match: TextMatch): Range | null {
    if (
      match.start < 0 ||
      match.end > index.text.length ||
      match.start >= match.end
    ) {
      return null;
    }

    const startSegment = this.findSegmentForOffset(index, match.start);
    const endSegment = this.findSegmentForOffset(index, match.end - 1);

    if (!startSegment || !endSegment) {
      return null;
    }

    const range = document.createRange();

    // Calculate local offsets
    const startOffset = match.start - startSegment.textStart;
    const endOffset = match.end - endSegment.textStart;

    range.setStart(startSegment.node, startOffset);
    range.setEnd(endSegment.node, endOffset);

    return range;
  }

  private findSegmentForOffset(index: TextIndex, offset: number) {
    // Basic linear search (sufficient for now per design)
    return index.segments.find(
      (s) => offset >= s.textStart && offset < s.textEnd,
    );
  }
}
