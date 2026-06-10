import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    # API Configurations
    GEMINI_API_KEY: str = Field(default="", validation_alias="GEMINI_API_KEY")
    
    # Database Configurations (MongoDB)
    MONGODB_URI: str = Field(default="mongodb://localhost:27017", validation_alias="MONGODB_URI")
    MONGODB_DB_NAME: str = Field(default="recruitment_bot", validation_alias="MONGODB_DB_NAME")
    
    # JWT Configurations
    JWT_SECRET: str = Field(default="super_secret_key_change_me_in_production_1234567890", validation_alias="JWT_SECRET")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 180  # 3 hours for interview sessions
    
    # Storage paths
    UPLOAD_DIR: str = "uploads"
    
    # Pinecone configurations
    PINECONE_API_KEY: str = Field(default="", validation_alias="PINECONE_API_KEY")
    PINECONE_INDEX_NAME: str = Field(default="interview-questions", validation_alias="PINECONE_INDEX_NAME")
    
    # Rate Limiting
    RATE_LIMIT_CALLS: int = 60
    RATE_LIMIT_WINDOW_SECONDS: int = 60

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

# Ensure directories exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
