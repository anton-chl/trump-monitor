import { parseModelJson } from "../src/classify/parseModelJson.js";

describe("malformed model output handling", () => {
  it("throws when no json can be extracted", () => {
    expect(() => parseModelJson("definitely not json")).toThrow(/json/i);
  });
});
