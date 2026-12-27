import { describe, expect, it } from "vitest";
import { PARTY, inviteShareText, inviteUrl, whatsappInviteLink } from "./party";

describe("link de WhatsApp", () => {
  it("inclui o endereço público do convite", () => {
    const href = whatsappInviteLink("Lia");
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("https://wellpaid.com.br/convite?para=Lia");
    expect(inviteShareText("Lia")).toContain("Oi, Lia!");
    expect(inviteShareText("Lia")).toContain("confirmar presença");
    expect(inviteUrl()).toBe("https://wellpaid.com.br/convite");
  });
});

describe("mensagem depois da confirmação", () => {
  it("traz o recado da Rebecca para quem confirmou", async () => {
    expect(PARTY.confirmYesMessage).toContain("Olaaa, fico feliz que você confirmou.");
    expect(PARTY.confirmYesMessage).toContain("Nos vemos no meu aniversário");
    expect(PARTY.confirmYesMessage).toContain("todo amor e carinho");
  });
});
