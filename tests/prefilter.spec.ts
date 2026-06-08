import { detectTickers, keywordPrefilter } from "../src/classify/prefilter.js";

describe("ticker detection", () => {
  it("finds ticker-like symbols prefixed with dollar sign", () => {
    expect(detectTickers("Watching $AAPL and $TSLA into earnings")).toEqual(["AAPL", "TSLA"]);
  });

  it("ignores lowercase ticker-like strings", () => {
    expect(detectTickers("maybe $aapl but not really")).toEqual([]);
  });
});

describe("keyword prefilter", () => {
  it("matches configured investment or policy keywords", () => {
    const result = keywordPrefilter("New tariffs on steel and aluminum imports.");
    expect(result.matched).toBe(true);
    expect(result.matchedKeywords).toEqual(expect.arrayContaining(["tariffs", "steel", "aluminum"]));
  });

  it("does not match generic rhetoric without market terms", () => {
    const result = keywordPrefilter("MAKE AMERICA GREAT AGAIN!");
    expect(result.matched).toBe(false);
  });

  it("does not false-positive short keywords inside larger words", () => {
    const result = keywordPrefilter("He said the rally was tremendous.");
    expect(result.matched).toBe(false);
  });
});
