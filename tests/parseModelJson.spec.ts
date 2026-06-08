import { parseModelJson } from "../src/classify/parseModelJson.js";

describe("Gemini JSON parsing", () => {
  it("parses valid json output", () => {
    const result = parseModelJson(
      JSON.stringify({
        useful: true,
        category: "company_specific",
        urgency: "high",
        confidence: 0.9,
        tickers: ["DJT"],
        companies: ["Trump Media & Technology Group"],
        sectors: ["social media"],
        assets: [],
        marketMechanism: "Company-specific remarks can move sentiment.",
        reason: "Direct company relevance.",
        isDirectBuySellRecommendation: false,
        isPolicyCatalyst: false,
        isCompanySpecific: true,
      }),
    );

    expect(result.category).toBe("company_specific");
    expect(result.tickers).toEqual(["DJT"]);
  });

  it("parses fenced json output", () => {
    const result = parseModelJson(`\`\`\`json
{"useful":false,"category":"irrelevant","urgency":"low","confidence":0.12,"tickers":[],"companies":[],"sectors":[],"assets":[],"marketMechanism":"","reason":"No market relevance.","isDirectBuySellRecommendation":false,"isPolicyCatalyst":false,"isCompanySpecific":false}
\`\`\``);

    expect(result.useful).toBe(false);
    expect(result.category).toBe("irrelevant");
  });
});
