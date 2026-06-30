from pymongo import AsyncMongoClient
from ..config import get_settings

settings = get_settings()
mongo_client: AsyncMongoClient = AsyncMongoClient(
    settings.mongo_url,
    serverSelectionTimeoutMS=5000,
)
