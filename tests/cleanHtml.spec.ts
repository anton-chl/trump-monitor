import { cleanHtml } from "../src/utils/cleanHtml.js";

describe("cleanHtml", () => {
  it("strips tags, decodes entities, and normalizes whitespace", () => {
    expect(cleanHtml("<p>Hello&nbsp;<strong>World</strong><br>Line 2</p>")).toBe("Hello World\nLine 2");
  });

  it("returns empty string for nullish input", () => {
    expect(cleanHtml("")).toBe("");
    expect(cleanHtml(null)).toBe("");
    expect(cleanHtml(undefined)).toBe("");
  });
});
