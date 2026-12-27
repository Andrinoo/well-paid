import { useEffect, useMemo, useState, type FormEvent } from "react";
import { login } from "../api";
import { getAccessToken, isSignedIn } from "../session";
import { ApiError, listRsvps, type RsvpListResult, type RsvpRow } from "./api";
import "./rebecca.css";

type PresenceFilter = "all" | "yes" | "no";

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function matchesQuery(item: RsvpRow, query: string): boolean {
  if (!query) return true;
  const haystack = `${item.child_name} ${item.guardian_name} ${item.message ?? ""}`.toLowerCase();
  return haystack.includes(query);
}

export function GuestListPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<RsvpListResult | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PresenceFilter>("all");

  async function loadList() {
    const token = getAccessToken();
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      setData(await listRsvps(token));
    } catch (err) {
      setData(null);
      setError(
        err instanceof ApiError
          ? "Não foi possível abrir a lista. Entre com a conta autorizada."
          : "Falha ao carregar as confirmações.",
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    document.documentElement.dataset.theme = "light";
    document.documentElement.style.colorScheme = "light";
    document.title = "Rebecca — confirmações";
    if (isSignedIn()) void loadList();
  }, []);

  async function onLogin(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      await loadList();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível entrar.");
      setBusy(false);
    }
  }

  const visible = useMemo(() => {
    if (!data) return [];
    const needle = query.trim().toLowerCase();
    return data.items.filter((item) => {
      if (filter === "yes" && !item.attending) return false;
      if (filter === "no" && item.attending) return false;
      return matchesQuery(item, needle);
    });
  }, [data, filter, query]);

  const visibleGuests = visible.reduce(
    (sum, item) => sum + (item.attending ? item.companions_count : 0),
    0,
  );

  return (
    <div className="rb-page rb-page-list">
      <div className="rb-petals" aria-hidden>
        {Array.from({ length: 8 }, (_, petal) => (
          <span
            key={petal}
            className="rb-petal"
            style={{
              left: `${10 + petal * 11}%`,
              animationDuration: `${10 + (petal % 4)}s`,
              animationDelay: `${petal * 0.5}s`,
            }}
          />
        ))}
      </div>

      <main className="rb-list">
        <p className="rb-kicker">Área da família</p>
        <h1 className="rb-title">Confirmações</h1>
        <p className="rb-lead">Quem respondeu o convite de um dia de bailarina com Rebecca.</p>

        {!data ? (
          <form className="rb-form rb-section rb-login-card" onSubmit={onLogin}>
            <h2>Entrar para ver a lista</h2>
            <p>Os dados de quem confirmou ficam só nesta tela.</p>
            <label>
              E-mail
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
            </label>
            <label>
              Senha
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                required
              />
            </label>
            {error ? <p className="rb-error">{error}</p> : null}
            <button className="rb-btn rb-btn-primary" type="submit" disabled={busy}>
              {busy ? "Abrindo..." : "Ver confirmações"}
            </button>
          </form>
        ) : (
          <>
            <section className="rb-total-hero" aria-live="polite">
              <span>Total de confirmações</span>
              <strong>{data.total}</strong>
              <p>
                {data.attending_count} vão · {data.declined_count} não vão · {data.guests_expected} pessoas
                esperadas
              </p>
            </section>

            <div className="rb-stats rb-stats-4">
              <div className="rb-chip">
                <span>Respostas</span>
                <strong>{data.total}</strong>
              </div>
              <div className="rb-chip">
                <span>Vão</span>
                <strong>{data.attending_count}</strong>
              </div>
              <div className="rb-chip">
                <span>Não vão</span>
                <strong>{data.declined_count}</strong>
              </div>
              <div className="rb-chip">
                <span>Pessoas</span>
                <strong>{data.guests_expected}</strong>
              </div>
            </div>

            <section className="rb-section rb-table-card">
              <div className="rb-table-toolbar">
                <label className="rb-search">
                  Buscar
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Nome da criança, responsável ou recado"
                  />
                </label>
                <div className="rb-choice rb-filter" role="group" aria-label="Filtrar presença">
                  <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                    Todas
                  </button>
                  <button type="button" aria-pressed={filter === "yes"} onClick={() => setFilter("yes")}>
                    Vão
                  </button>
                  <button type="button" aria-pressed={filter === "no"} onClick={() => setFilter("no")}>
                    Não vão
                  </button>
                </div>
                <button className="rb-btn rb-btn-ghost" type="button" onClick={() => void loadList()} disabled={busy}>
                  {busy ? "Atualizando..." : "Atualizar"}
                </button>
              </div>

              {error ? <p className="rb-error">{error}</p> : null}

              {visible.length === 0 ? (
                <p className="rb-empty">
                  {data.total === 0
                    ? "Ainda não há confirmações."
                    : "Nenhuma confirmação combina com essa busca."}
                </p>
              ) : (
                <div className="rb-table-wrap">
                  <table className="rb-table">
                    <thead>
                      <tr>
                        <th>Criança</th>
                        <th>Responsável</th>
                        <th>Presença</th>
                        <th>Pessoas</th>
                        <th>Recado</th>
                        <th>Quando</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((item) => (
                        <tr key={item.id}>
                          <td data-label="Criança">{item.child_name}</td>
                          <td data-label="Responsável">{item.guardian_name}</td>
                          <td data-label="Presença">
                            <span className={item.attending ? "rb-pill rb-pill-yes" : "rb-pill rb-pill-no"}>
                              {item.attending ? "Vai" : "Não vai"}
                            </span>
                          </td>
                          <td data-label="Pessoas">{item.attending ? item.companions_count : "—"}</td>
                          <td data-label="Recado">{item.message || "—"}</td>
                          <td data-label="Quando">{formatWhen(item.updated_at || item.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={3}>
                          {visible.length} {visible.length === 1 ? "confirmação" : "confirmações"} nesta vista
                        </td>
                        <td>{visibleGuests}</td>
                        <td colSpan={2}>Total geral: {data.total}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export { formatWhen };
