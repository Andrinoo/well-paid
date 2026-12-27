import { describe, expect, it } from "vitest";
import { formatWhen } from "./GuestListPage";

describe("data da confirmação", () => {
  it("formata a data no padrão brasileiro", () => {
    expect(formatWhen("2026-12-27T15:04:00.000Z")).toMatch(/27\/12\/2026/);
  });

  it("mostra traço quando a data é inválida", () => {
    expect(formatWhen("nao-e-data")).toBe("—");
  });
});
