import { describe, expect, it } from "vitest";
import { chunk, mockItems, parseGetItemsResponse } from "@/lib/amazon/creators-api";

describe("parseGetItemsResponse", () => {
  it("lit le prix de l'offre gagnante", () => {
    const result = parseGetItemsResponse(
      {
        itemsResult: {
          items: [
            {
              asin: "B08N5WRWNW",
              detailPageURL: "https://www.amazon.fr/dp/B08N5WRWNW?tag=x-21",
              itemInfo: { title: { displayValue: "Casque audio" } },
              images: { primary: { medium: { url: "https://m.media-amazon.com/images/I/x.jpg" } } },
              offersV2: {
                listings: [
                  { isBuyBoxWinner: false, price: { money: { amount: 99.99, currency: "EUR" } } },
                  {
                    isBuyBoxWinner: true,
                    price: { money: { amount: 79.9, currency: "EUR" } },
                    availability: { type: "IN_STOCK" },
                  },
                ],
              },
            },
          ],
        },
      },
      ["B08N5WRWNW"],
    );
    expect(result.errors).toEqual([]);
    expect(result.items[0]).toMatchObject({
      asin: "B08N5WRWNW",
      title: "Casque audio",
      price: 79.9,
      currency: "EUR",
      available: true,
    });
  });

  it("gère un produit sans offre et un produit manquant", () => {
    const result = parseGetItemsResponse(
      {
        itemsResult: { items: [{ asin: "B000000001", offersV2: null }] },
        errors: [{ code: "InvalidParameterValue", message: "The ItemId B000000002 is not accessible" }],
      },
      ["B000000001", "B000000002", "B000000003"],
    );
    expect(result.items[0]).toMatchObject({ asin: "B000000001", price: null, available: false });
    expect(result.errors).toEqual([
      { asin: "B000000002", message: "The ItemId B000000002 is not accessible" },
      { asin: "B000000003", message: "Produit introuvable" },
    ]);
  });
});

describe("mockItems", () => {
  it("donne un prix stable pour une même heure", () => {
    const t = Date.parse("2026-12-15T12:10:00Z");
    expect(mockItems(["B08N5WRWNW"], t)).toEqual(mockItems(["B08N5WRWNW"], t + 60_000));
    expect(mockItems(["B08N5WRWNW"], t).items[0].price).toBeGreaterThan(0);
  });
});

describe("chunk", () => {
  it("découpe par paquets", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
