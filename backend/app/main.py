import json
import logging
import asyncio
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.api.routes import (
    admin,
    announcements,
    auth,
    birthday_rsvp,
    categories,
    dashboard,
    emergency_reserve,
    expenses,
    families,
    family_financial,
    goals,
    health,
    income_categories,
    incomes,
    investments,
    media,
    receivables,
    shopping_lists,
    superadmin_billing,
    telemetry,
)
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.limiter import limiter
from app.services.entitlements import expire_trials
from app.services.signup_guard import expire_stale_unverified
from app.services.goal_price_tracking import run_goal_price_tracking_cycle
from app.services.ticker_cache import ticker_cache_service

logger = logging.getLogger(__name__)
settings = get_settings()

def _log_smtp_status() -> None:
    s = get_settings()
    host = (s.smtp_host or "").strip()
    if not host:
        logger.warning(
            "SMTP não configurado (SMTP_HOST vazio): POST /auth/forgot-password não envia e-mail. "
            "Preenche SMTP_* e MAIL_FROM no .env, reinicia o Uvicorn. "
            "Para testar sem mail: APP_ENV=development (dev_reset_token na resposta) ou regista primeiro o utilizador."
        )
        return
    mf = (s.mail_from or s.smtp_user or "").strip()
    if not mf:
        logger.warning(
            "SMTP_HOST definido mas falta MAIL_FROM (ou SMTP_USER): o envio de recuperação de senha será ignorado."
        )
    else:
        logger.info("SMTP ativo: host=%s port=%s mail_from=%s", host, s.smtp_port, mf)


def _warm_ticker_cache() -> None:
    try:
        ticker_cache_service.warm_up()
        logger.info("Ticker cache warmed on startup.")
    except Exception:
        logger.exception("Failed to warm ticker cache on startup.")


async def _goal_tracking_loop() -> None:
    while True:
        try:
            with SessionLocal() as db:
                result = run_goal_price_tracking_cycle(db)
                logger.info(
                    "Goal tracking cycle finished: scanned=%s updated=%s alerts=%s",
                    result.get("scanned", 0),
                    result.get("updated", 0),
                    result.get("alerts", 0),
                )
        except Exception:
            logger.exception("Goal tracking cycle failed.")
        minutes = max(15, int(get_settings().goal_tracking_scheduler_minutes))
        await asyncio.sleep(minutes * 60)


async def _trial_expiry_loop() -> None:
    while True:
        try:
            with SessionLocal() as db:
                n = expire_trials(db)
                stale = expire_stale_unverified(db)
                if n:
                    logger.info("Trial expiry: deactivated=%s", n)
                if stale:
                    logger.info("Unverified signup expiry: deactivated=%s", stale)
        except Exception:
            logger.exception("Trial expiry cycle failed.")
        await asyncio.sleep(60 * 60)


@asynccontextmanager
async def lifespan(_: FastAPI):
    _log_smtp_status()
    _warm_ticker_cache()
    tracking_task = None
    expiry_task = asyncio.create_task(_trial_expiry_loop())
    if get_settings().goal_tracking_enabled:
        tracking_task = asyncio.create_task(_goal_tracking_loop())
    yield
    expiry_task.cancel()
    if tracking_task is not None:
        tracking_task.cancel()


_docs = None if get_settings().app_env.strip().lower() == "production" else "/docs"
_redoc = None if _docs is None else "/redoc"
app = FastAPI(
    title="Well Paid API",
    version="0.1.0",
    lifespan=lifespan,
    docs_url=_docs,
    redoc_url=_redoc,
    openapi_url=None if _docs is None else "/openapi.json",
)
app.state.limiter = limiter


@app.get("/")
def root() -> dict[str, str]:
    """Raiz: evita 404 ao abrir a URL do deploy no browser; a API vive em /health, /auth, …"""
    return {
        "service": "Well Paid API",
        "health": "/health",
    }


_ANDROID_UPDATE_JSON = Path(__file__).resolve().parent / "static" / "android-update.json"


@app.get("/android-update.json")
def android_update_manifest() -> dict:
    """Manifesto para a app Android (sideload): última versão e URL do APK HTTPS."""
    if not _ANDROID_UPDATE_JSON.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="android-update.json não configurado no servidor.",
        )
    try:
        return json.loads(_ANDROID_UPDATE_JSON.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"android-update.json inválido: {e}",
        ) from e


@app.post("/")
def root_post_rejected() -> None:
    """Evita 405 genérico: clientes que fazem POST na origem (URL mal configurada) recebem pista clara."""
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=(
            "Não use POST na raiz. Para login: POST /auth/login com JSON "
            '{"email","password"}. No app Flutter, API_BASE_URL deve ser só a origem '
            "(ex.: https://….vercel.app), sem path extra; rebuild com "
            "--dart-define=API_BASE_URL=…"
        ),
    )


def _rate_limit_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    return JSONResponse(
        status_code=429,
        content={"detail": "Muitas requisições; tente novamente em instantes."},
    )


app.add_exception_handler(RateLimitExceeded, _rate_limit_handler)
app.add_middleware(SlowAPIMiddleware)

_origins = settings.cors_origins_list
# Regex extra: Flutter web (Chrome) usa Origin http://localhost:PORT ou 127.0.0.1 — útil se
# no painel Vercel CORS_ORIGINS não estiver "*" e falharem preflight OPTIONS.
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?",
    allow_credentials=_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
    started = time.perf_counter()
    path = request.url.path
    method = request.method
    try:
        response = await call_next(request)
    except Exception:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        logger.exception(
            "HTTP request failed: method=%s path=%s request_id=%s elapsed_ms=%s",
            method,
            path,
            request_id,
            elapsed_ms,
        )
        raise
    elapsed_ms = int((time.perf_counter() - started) * 1000)
    response.headers["x-request-id"] = request_id
    logger.info(
        "HTTP request handled: method=%s path=%s status=%s request_id=%s elapsed_ms=%s",
        method,
        path,
        response.status_code,
        request_id,
        elapsed_ms,
    )
    return response

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(birthday_rsvp.router)
_sa_prefix = get_settings().superadmin_api_prefix_path
app.include_router(admin.router, prefix=_sa_prefix)
app.include_router(superadmin_billing.router, prefix=_sa_prefix)
app.include_router(announcements.router)
app.include_router(categories.router)
app.include_router(income_categories.router)
app.include_router(incomes.router)
app.include_router(dashboard.router)
app.include_router(expenses.router)
app.include_router(receivables.router)
app.include_router(goals.router)
app.include_router(media.router)
app.include_router(investments.router)
app.include_router(families.router)
app.include_router(family_financial.router)
app.include_router(emergency_reserve.router)
app.include_router(shopping_lists.router)
app.include_router(telemetry.router)
