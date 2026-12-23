import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.core.clock import now, today

STAGES = [
    {"key": "new", "label": "New", "probability": 10},
    {"key": "qualified", "label": "Qualified", "probability": 25},
    {"key": "proposal", "label": "Proposal", "probability": 50},
    {"key": "negotiation", "label": "Negotiation", "probability": 75},
    {"key": "won", "label": "Won", "probability": 100},
    {"key": "lost", "label": "Lost", "probability": 0},
]


def _quarter_start(d: datetime.date) -> str:
    month = ((d.month - 1) // 3) * 3 + 1
    return str(datetime.date(d.year, month, 1))


def _startup() -> None:
    from sqlalchemy import select

    from app.core.db import create_tables, get_connection
    from app.tables import organizations

    create_tables()
    with get_connection() as conn:
        row = conn.execute(select(organizations.c.id).limit(1)).first()
        if row is None:
            from app.seed.generate import generate, load

            load(generate(now()))


def create_app() -> FastAPI:
    import app.core.config as cfg_module

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        _startup()
        yield

    application = FastAPI(title="Accountable", lifespan=lifespan)

    @application.exception_handler(422)
    async def validation_exception_handler(request: Request, exc):
        from fastapi.exceptions import RequestValidationError

        if isinstance(exc, RequestValidationError):
            errors = {}
            for err in exc.errors():
                field = ".".join(str(loc) for loc in err["loc"] if loc != "body")
                errors[field] = err["msg"]
            return JSONResponse(status_code=422, content={"errors": errors})
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    @application.get("/api/meta")
    def get_meta():
        t = today()
        return {
            "today": str(t),
            "now": now().isoformat(),
            "stages": STAGES,
            "quarter_start": _quarter_start(t),
        }

    from app.activities.router import router as activity_router
    from app.contacts.router import router as contact_router
    from app.dashboard.router import router as dashboard_router
    from app.deals.router import router as deal_router
    from app.organizations.router import router as org_router
    from app.pipeline.router import router as pipeline_router

    application.include_router(org_router)
    application.include_router(contact_router)
    application.include_router(deal_router)
    application.include_router(activity_router)
    application.include_router(pipeline_router)
    application.include_router(dashboard_router)

    if cfg_module.settings.accountable_test:
        from app.testing import router as test_router

        application.include_router(test_router)

    return application


app = create_app()
