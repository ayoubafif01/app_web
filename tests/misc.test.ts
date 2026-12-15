import { describe, expect, it } from "vitest";
import { formatPrice, parsePriceInput } from "@/lib/format";
import { affiliateUrl } from "@/lib/amazon/affiliate";
import { signAlertId, verifyAlertToken } from "@/lib/alerts/link-token";
import { canAddAlert } from "@/lib/plans";
import { renderPriceDropEmail } from "@/lib/email";

describe("parsePriceInput", () => {
  it.each([
    ["49", 49],
    ["49,90", 49.9],
    ["49.9", 49.9],
    ["1 299,99 €", 1299.99],
  ])("%s → %s", (input, expected) => expect(parsePriceInput(input)).toBe(expected));
  it.each(["", "abc", "-5", "0", "12,345"])("refuse %s", (input) => expect(parsePriceInput(input)).toBeNull());
});

describe("formatPrice", () => {
  it("affiche en euros à la française", () => {
    expect(formatPrice(1299.9).replace(/\s/g, " ")).toBe("1 299,90 €");
    expect(formatPrice(null)).toBe("—");
  });
});

describe("affiliateUrl", () => {
  it("ajoute le tag partenaire", () => {
    expect(affiliateUrl("B08N5WRWNW", "www.amazon.fr", "monsite-21")).toBe(
      "https://www.amazon.fr/dp/B08N5WRWNW?tag=monsite-21",
    );
  });
});

describe("liens de désactivation", () => {
  it("valide la bonne signature et refuse les autres", () => {
    const token = signAlertId("abc", "secret");
    expect(verifyAlertToken("abc", token, "secret")).toBe(true);
    expect(verifyAlertToken("abd", token, "secret")).toBe(false);
    expect(verifyAlertToken("abc", "faux", "secret")).toBe(false);
    expect(verifyAlertToken("abc", token, "")).toBe(false);
  });
});

describe("plans", () => {
  it("limite le gratuit à 3 alertes", () => {
    expect(canAddAlert("free", 2)).toBe(true);
    expect(canAddAlert("free", 3)).toBe(false);
    expect(canAddAlert("premium", 3)).toBe(true);
  });
});

describe("e-mail d'alerte", () => {
  it("échappe le titre du produit", () => {
    const { html, subject } = renderPriceDropEmail({
      to: "a@b.fr",
      productTitle: "<script>x</script> Casque",
      imageUrl: null,
      price: 40,
      targetPrice: 50,
      buyUrl: "https://www.amazon.fr/dp/B08N5WRWNW?tag=t-21",
      disableUrl: "https://site.fr/api/alertes/1/desactiver?token=x",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("Partenaire Amazon");
    expect(subject).toContain("40,00");
  });
});
