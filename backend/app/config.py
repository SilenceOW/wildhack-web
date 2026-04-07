from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://wildhack:wildhack@db:5432/wildhack"
    truck_capacity: int = 50
    forecast_interval_minutes: int = 30
    planning_horizon_hours: int = 2
    overflow_threshold_percent: int = 85
    deficit_alert_threshold: int = 3
    status_tick_minutes: int = 5

    model_config = {"env_file": ".env"}


settings = Settings()
