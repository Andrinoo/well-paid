import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ApiError, submitRsvp } from "./api";
import { PARTY, whatsappInviteLink } from "./party";
import "./rebecca.css";

const PETALS = Array.from({ length: 10 }, (_, index) => index);

export function InvitePage() {
  const guestName = useMemo(() => {
    const value = new URLSearchParams(window.location.search).get("para");
    return value?.trim() || "";
  }, []);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [guardianName, setGuardianName] = useState("");
  const [childName, setChildName] = useState(guestName);
  const [attending, setAttending] = useState(true);
  const [companions, setCompanions] = useState(2);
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
    const probe = new AbortController();
    fetch(PARTY.videoSrc, { method: "HEAD", signal: probe.signal })
      .then((response) => {
        if (response.ok) setVideoReady(true);
      })
      .catch(() => undefined);
    return () => probe.abort();
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => firstFieldRef.current?.focus(), 40);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [modalOpen]);

  function openModal() {
    setError(null);
    setModalOpen(true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (guardianName.trim().length < 2 || childName.trim().length < 2) {
      setError("Preencha o nome de quem confirma e o nome da criança.");
      return;
    }
    setBusy(true);
    try {
      await submitRsvp({
        guardian_name: guardianName.trim(),
        child_name: childName.trim(),
        attending,
        companions_count: attending ? companions : 1,
        message: message.trim() || undefined,
      });
      setDone(attending ? PARTY.confirmYesMessage : PARTY.confirmNoMessage);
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
    <div className="rb-page rb-page-invite">
      <div className="rb-petals" aria-hidden>
        {PETALS.map((petal) => (
          <span
            key={petal}
            className="rb-petal"
            style={{
              left: `${8 + petal * 9}%`,
              animationDuration: `${9 + (petal % 5)}s`,
              animationDelay: `${petal * 0.45}s`,
            }}
          />
        ))}
      </div>

      <main className="rb-stage">
        <header className="rb-stage-head">
          <h1 className="rb-title">{PARTY.themeLabel}</h1>
          {guestName ? <span className="rb-guest">Este convite é para {guestName}</span> : null}
          <div className="rb-meta rb-meta-compact">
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
        </header>

        <section className="rb-video rb-video-stage" id="video" aria-label="Recado da Rebecca">
          {videoReady ? (
            <video
              controls
              playsInline
              muted
              autoPlay
              poster={PARTY.posterSrc}
              onError={() => setVideoReady(false)}
            >
              <source src={PARTY.videoSrc} type="video/mp4" />
            </video>
          ) : (
            <div className="rb-video-fallback" aria-label="Convite da Rebecca" />
          )}
        </section>

        <p className="rb-stage-share">
          <a href={whatsappInviteLink(guestName)} target="_blank" rel="noreferrer">
            Enviar este convite no WhatsApp
          </a>
        </p>
      </main>

      <div className="rb-float">
        <button className="rb-btn rb-btn-primary rb-float-btn" type="button" onClick={openModal}>
          {done ? "Ver confirmação" : "Confirmar"}
        </button>
      </div>

      {modalOpen ? (
        <div className="rb-modal" role="presentation" onClick={() => setModalOpen(false)}>
          <div
            className="rb-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rb-confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rb-sheet-handle" aria-hidden />
            <div className="rb-sheet-head">
              <h2 id="rb-confirm-title">Confirmar presença</h2>
              <button className="rb-sheet-close" type="button" onClick={() => setModalOpen(false)} aria-label="Fechar">
                ×
              </button>
            </div>

            {done ? (
              <div className="rb-success">
                <p>{done}</p>
                {attending ? <p className="rb-success-sign">Rebecca</p> : null}
                <button className="rb-btn rb-btn-primary" type="button" onClick={() => setModalOpen(false)}>
                  Fechar
                </button>
              </div>
            ) : (
              <form className="rb-form" onSubmit={onSubmit}>
                {guestName ? (
                  <p className="rb-prefill">Este convite é para {guestName}. Confira se o nome está certo.</p>
                ) : null}
                <label>
                  Nome da criança
                  <input
                    ref={firstFieldRef}
                    value={childName}
                    onChange={(event) => setChildName(event.target.value)}
                    autoComplete="off"
                    required
                  />
                </label>
                <label>
                  Nome de quem confirma
                  <input
                    value={guardianName}
                    onChange={(event) => setGuardianName(event.target.value)}
                    autoComplete="name"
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
                  <div className="rb-stepper">
                    <span>Quantas pessoas vão</span>
                    <div>
                      <button
                        type="button"
                        aria-label="Diminuir"
                        onClick={() => setCompanions((value) => Math.max(1, value - 1))}
                      >
                        −
                      </button>
                      <strong>{companions}</strong>
                      <button
                        type="button"
                        aria-label="Aumentar"
                        onClick={() => setCompanions((value) => Math.min(8, value + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ) : null}
                <label>
                  Recado para a Rebecca
                  <textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    maxLength={500}
                    placeholder="Opcional"
                    rows={2}
                  />
                </label>
                {error ? <p className="rb-error">{error}</p> : null}
                <button className="rb-btn rb-btn-primary" type="submit" disabled={busy}>
                  {busy ? "Enviando..." : "Confirmar agora"}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
