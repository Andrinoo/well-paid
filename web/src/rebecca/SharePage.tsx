import { useEffect, useMemo, useState } from "react";
import { inviteShareText, inviteUrl, whatsappInviteLink } from "./party";
import "./rebecca.css";

export function SharePage() {
  const [guestName, setGuestName] = useState("");
  const [copied, setCopied] = useState(false);
  const name = guestName.trim();
  const link = useMemo(() => inviteUrl(name), [name]);
  const text = useMemo(() => inviteShareText(name), [name]);

  useEffect(() => {
    document.documentElement.dataset.theme = "light";
    document.documentElement.style.colorScheme = "light";
    document.title = "Rebecca — enviar convite";
  }, []);

  async function copyLink() {
    let copiedOk = false;
    try {
      await Promise.race([
        navigator.clipboard.writeText(link),
        new Promise((_, reject) => {
          window.setTimeout(() => reject(new Error("clipboard-timeout")), 800);
        }),
      ]);
      copiedOk = true;
    } catch {
      const field = document.createElement("textarea");
      field.value = link;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      copiedOk = document.execCommand("copy");
      field.remove();
    }
    if (!copiedOk) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="rb-page rb-page-list">
      <main className="rb-list">
        <p className="rb-kicker">Área da família</p>
        <h1 className="rb-title">Enviar convite</h1>
        <p className="rb-lead">
          Monte o link do WhatsApp com o nome de quem vai receber. A pessoa abre o convite e só confere os dados.
        </p>

        <section className="rb-section rb-login-card">
          <label className="rb-search">
            Nome de quem vai receber
            <input
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
              placeholder="Ex.: Lia"
              autoComplete="off"
            />
          </label>

          <div className="rb-share-preview">
            <img src="/convite/fundo.jpg?v=2" alt="Convite de aniversário da Rebecca" />
            <div>
              <p className="rb-kicker">Mensagem pronta</p>
              <p className="rb-share-text">{text}</p>
              <label className="rb-search">
                Link do convite
                <input className="rb-share-link" value={link} readOnly onFocus={(event) => event.currentTarget.select()} />
              </label>
            </div>
          </div>

          <div className="rb-actions">
            <a className="rb-btn rb-btn-primary" href={whatsappInviteLink(name)} target="_blank" rel="noreferrer">
              Enviar no WhatsApp
            </a>
            <button className="rb-btn rb-btn-ghost" type="button" onClick={() => void copyLink()}>
              {copied ? "Link copiado" : "Copiar link"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
