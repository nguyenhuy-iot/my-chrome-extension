export interface TextSegment {
  node: Text;
  textStart: number;
  textEnd: number;
}

export interface TextIndex {
  root: Element;
  text: string;
  segments: readonly TextSegment[];
  version: number;
}
