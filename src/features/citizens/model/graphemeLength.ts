const segmenter = new Intl.Segmenter("ru", { granularity: "grapheme" });

export const graphemeLength = (value: string) =>
  Array.from(segmenter.segment(value.trim())).length;
