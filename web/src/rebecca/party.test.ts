import { describe, expect, it } from "vitest";
import { whatsappInviteLink } from "./party";

describe("link de WhatsApp", () => {
  it("inclui o endereço público do convite", () => {
    const href = whatsappInviteLink("Lia");
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("https://wellpaid.com.br/rebecca?para=Lia");
  });
});
