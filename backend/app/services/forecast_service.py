import logging
import os
import pickle
from datetime import datetime, timedelta, timezone

import numpy as np
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Forecast, Route

logger = logging.getLogger(__name__)

MODEL_PATH = "/app/ml/model.pkl"

_model = None


def load_model():
    global _model
    if os.path.exists(MODEL_PATH):
        with open(MODEL_PATH, "rb") as f:
            _model = pickle.load(f)
        logger.info("ML model loaded from %s", MODEL_PATH)
    else:
        logger.warning("No ML model found at %s - using stub predictions", MODEL_PATH)
        _model = None


def predict_stub(route_id: int, timestamp: datetime) -> float:
    """Deterministic stub: returns a pseudo-random volume based on route_id and hour."""
    rng = np.random.default_rng(route_id + timestamp.hour)
    return float(max(0, rng.normal(loc=50, scale=30)))


async def run_forecast(session: AsyncSession) -> list[Forecast]:
    """Run forecast for all routes at the upcoming time slots."""
    now = datetime.utcnow()  # naive UTC — matches TIMESTAMP WITHOUT TIME ZONE in DB
    horizon = settings.planning_horizon_hours

    routes = (await session.execute(select(Route))).scalars().all()

    forecasts = []
    for route in routes:
        for h in range(0, horizon * 2):
            ts = now + timedelta(minutes=30 * h)

            if _model is not None:
                volume = float(_model.predict([[route.id, ts.hour, ts.minute]])[0])
            else:
                volume = predict_stub(route.id, ts)

            forecast = Forecast(
                route_id=route.id,
                timestamp=ts,
                predicted_volume=volume,
                model_version="stub" if _model is None else "v1",
            )
            forecasts.append(forecast)

    session.add_all(forecasts)
    await session.commit()
    logger.info("Generated %d forecasts for %d routes", len(forecasts), len(routes))
    return forecasts
