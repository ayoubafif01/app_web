import { describe, expect, it } from "vitest";
import { extractAsin, isShortLink } from "@/lib/amazon/asin";

describe("extractAsin", () => {
  it.each([
    ["https://www.amazon.fr/dp/B0BSHF7WHW", "B0BSHF7WHW"],
    ["https://www.amazon.fr/Apple-AirPods-Pro/dp/B0CHWRXH8B/ref=sr_1_1?crid=X&keywords=airpods", "B0CHWRXH8B"],
    ["https://www.amazon.fr/gp/product/B08N5WRWNW?th=1", "B08N5WRWNW"],
    ["https://m.amazon.fr/gp/aw/d/B08N5WRWNW", "B08N5WRWNW"],
    ["amazon.fr/dp/b08n5wrwnw", "B08N5WRWNW"],
    ["B08N5WRWNW", "B08N5WRWNW"],
    ["  b08n5wrwnw  ", "B08N5WRWNW"],
  ])("%s → %s", (input, expected) => {
    expect(extractAsin(input)).toBe(expected);
  });

  it.each([
    "",
    "bonjour",
    "https://www.vinted.fr/items/123",
    "https://www.amazon.de/dp/B08N5WRWNW",
    "https://evil.com/dp/B08N5WRWNW",
    "https://www.amazon.fr/s?k=casque",
    "https://www.amazon.fr.evil.com/dp/B08N5WRWNW",
  ])("refuse %s", (input) => {
    expect(extractAsin(input)).toBeNull();
  });
});

describe("isShortLink", () => {
  it("reconnaît les liens courts Amazon", () => {
    expect(isShortLink("https://amzn.eu/d/abc123")).toBe(true);
    expect(isShortLink("https://www.amazon.fr/dp/B08N5WRWNW")).toBe(false);
    expect(isShortLink("pas un lien")).toBe(false);
  });
});
