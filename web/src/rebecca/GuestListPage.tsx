import { useEffect, useState, type FormEvent } from "react";
import { login } from "../api";
import { getAccessToken, isSignedIn } from "../session";
import { ApiError, listRsvps, type RsvpListResult } from "./api";
import "./rebecca.css";

export function GuestListPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<RsvpListResult | null>(null);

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
          ? "Não foi possível abrir a lista. Entre com a conta da família."
          : "Falha ao carregar as confirmações.",
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    document.title = "Rebecca — lista de presença";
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

  return (
    <div className="rb-page">
      <main className="rb-list">
        <p className="rb-kicker">Área da família</p>
        <h1 className="rb-title">Presenças</h1>
        <p className="rb-lead">Lista das confirmações enviadas pelo convite da Rebecca.</p>

        {!data ? (
          <form className="rb-form rb-section" onSubmit={onLogin}>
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
              {busy ? "Abrindo..." : "Ver lista"}
            </button>
          </form>
        ) : (
          <section className="rb-section">
            <div className="rb-stats">
              <div className="rb-chip">
                <span>Confirmados</span>
                <strong>{data.attending_count}</strong>
              </div>
              <div className="rb-chip">
                <span>Pessoas esperadas</span>
                <strong>{data.guests_expected}</strong>
              </div>
              <div className="rb-chip">
                <span>Não vão</span>
                <strong>{data.declined_count}</strong>
              </div>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="rb-table">
                <thead>
                  <tr>
                    <th>Criança</th>
                    <th>Responsável</th>
                    <th>Presença</th>
                    <th>Pessoas</th>
                    <th>Recado</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.child_name}</td>
                      <td>{item.guardian_name}</td>
                      <td>{item.attending ? "Vai" : "Não vai"}</td>
                      <td>{item.attending ? item.companions_count : "—"}</td>
                      <td>{item.message || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
