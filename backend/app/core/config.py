from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    accountable_db: str = "data/accountable.db"
    accountable_now: Optional[str] = None
    accountable_test: bool = False


settings = Settings()
