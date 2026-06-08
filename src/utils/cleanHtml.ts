import { decode } from "he";
import { htmlToText } from "html-to-text";

export function cleanHtml(input: string | null | undefined): string {
  if (!input) {
    return "";
  }

  const normalized = input.replace(/<br\s*\/?>/gi, "\n");
  const text = htmlToText(normalized, {
    selectors: [
      { selector: "a", options: { ignoreHref: true } },
      { selector: "img", format: "skip" },
    ],
    wordwrap: false,
    preserveNewlines: true,
  });

  return decode(text)
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
