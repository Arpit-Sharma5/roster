from .client import mongo_client
from ..config import get_settings

database = mongo_client[get_settings().mongo_database]
