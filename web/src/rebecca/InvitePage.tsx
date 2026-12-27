import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiError, submitRsvp } from "./api";
import { PARTY, whatsappInviteLink } from "./party";
import "./rebecca.css";

const PETALS = Array.from({ length: 14 }, (_, index) => index);

export function InvitePage() {
  const guestName = useMemo(() => {
    const value = new URLSearchParams(window.location.search).get("para");
    return value?.trim() || "";
  }, []);
  const [videoReady, setVideoReady] = useState(true);
  const [guardianName, setGuardianName] = useState("");
  const [childName, setChildName] = useState(guestName);
  const [attending, setAttending] = useState(true);
  const [companions, setCompanions] = useState("2");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = "light";
    document.documentElement.style.colorScheme = "light";
    document.title = "Rebecca — convite de aniversário";
    const meta = document.querySelector('meta[name="description"]');
    meta?.setAttribute(
      "content",
      "A Rebecca convida você para o aniversário dela, com tema de bailarina. Confirme presença neste convite.",
    );
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (guardianName.trim().length < 2 || childName.trim().length < 2) {
      setError("Preencha o nome de quem confirma e o nome da criança.");
      return;
    }
    setBusy(true);
    try {
      const result = await submitRsvp({
        guardian_name: guardianName.trim(),
        child_name: childName.trim(),
        attending,
        companions_count: attending ? Number(companions) || 1 : 1,
        message: message.trim() || undefined,
      });
      setDone(
        result.updated
          ? "Presença atualizada. Obrigada por avisar a família da Rebecca."
          : attending
            ? "Presença confirmada. A Rebecca vai ficar muito feliz."
            : "Recado recebido. Obrigada por avisar.",
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.status === 404
            ? "A confirmação ainda não está ligada no servidor. Tente de novo em instantes."
            : err.message
          : "Não foi possível enviar agora. Tente de novo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rb-page">
      <div className="rb-petals" aria-hidden>
        {PETALS.map((petal) => (
          <span
            key={petal}
            className="rb-petal"
            style={{
              left: `${6 + petal * 7}%`,
              animationDuration: `${9 + (petal % 5)}s`,
              animationDelay: `${petal * 0.45}s`,
            }}
          />
        ))}
      </div>

      <main className="rb-shell">
        <section className="rb-hero">
          <figure className="rb-art">
            <img src={PARTY.backgroundSrc} alt="Convite da Rebecca com tema de bailarina" />
          </figure>
          <div>
            <p className="rb-kicker">{PARTY.themeLabel}</p>
            <h1 className="rb-title">{PARTY.childFirstName}</h1>
            <p className="rb-lead">
              {PARTY.childFullName} preparou um convite especial para os amigos.
              Assista ao recado dela e confirme presença neste link.
            </p>
            {guestName ? <span className="rb-guest">Este convite é para {guestName}</span> : null}
            <div className="rb-meta">
              <div className="rb-chip">
                <span>Quando</span>
                <strong>{PARTY.dateLabel}</strong>
              </div>
              <div className="rb-chip">
                <span>Horário</span>
                <strong>{PARTY.timeLabel}</strong>
              </div>
              <div className="rb-chip">
                <span>Onde</span>
                <strong>{PARTY.placeName}</strong>
              </div>
            </div>
            <div className="rb-actions">
              <a className="rb-btn rb-btn-primary" href="#confirmar">
                Confirmar presença
              </a>
              <a className="rb-btn rb-btn-ghost" href={whatsappInviteLink(guestName)} target="_blank" rel="noreferrer">
                Enviar no WhatsApp
              </a>
            </div>
          </div>
        </section>

        <section className="rb-section" id="video">
          <h2>Um recado da Rebecca</h2>
          <p>Ela mesma convida os amigos para esse dia de bailarina.</p>
          <div className="rb-video">
            {videoReady ? (
              <video
                controls
                playsInline
                poster={PARTY.posterSrc}
                onError={() => setVideoReady(false)}
              >
                <source src={PARTY.videoSrc} type="video/mp4" />
              </video>
            ) : (
              <div className="rb-video-fallback">
                <div>
                  <strong>O vídeo da Rebecca entra aqui.</strong>
                  <p>Assim que a gravação estiver pronta, o recado aparece neste espaço.</p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rb-section" id="confirmar">
          <h2>Confirmar presença</h2>
          <p>Preencha o nome de quem vem para a família organizar a festa.</p>
          {done ? (
            <div className="rb-success">{done}</div>
          ) : (
            <form className="rb-form" onSubmit={onSubmit}>
              <label>
                Nome de quem confirma
                <input
                  value={guardianName}
                  onChange={(event) => setGuardianName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
              <label>
                Nome da criança
                <input
                  value={childName}
                  onChange={(event) => setChildName(event.target.value)}
                  required
                />
              </label>
              <div className="rb-choice" role="group" aria-label="Presença">
                <button type="button" aria-pressed={attending} onClick={() => setAttending(true)}>
                  Vamos sim
                </button>
                <button type="button" aria-pressed={!attending} onClick={() => setAttending(false)}>
                  Não poderemos ir
                </button>
              </div>
              {attending ? (
                <label>
                  Quantas pessoas vão
                  <select value={companions} onChange={(event) => setCompanions(event.target.value)}>
                    {Array.from({ length: 8 }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label>
                Recado para a Rebecca
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={500}
                  placeholder="Se quiser, deixe um carinho."
                />
              </label>
              {error ? <p className="rb-error">{error}</p> : null}
              <button className="rb-btn rb-btn-primary" type="submit" disabled={busy}>
                {busy ? "Enviando..." : "Enviar confirmação"}
              </button>
            </form>
          )}
        </section>

        <p className="rb-foot">
          {PARTY.hostLine}. Os dados deste convite servem só para organizar a festa.
        </p>
      </main>
    </div>
  );
}
