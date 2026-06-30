from datetime import datetime
from typing import NotRequired, TypedDict

from pymongo.asynchronous.collection import AsyncCollection
from ..db import database


class FileSchema(TypedDict):
    name: str
    status: str
    created_at: datetime
    updated_at: datetime
    expires_at: datetime
    extracted_data: NotRequired[dict]
    result: NotRequired[str]


COLLECTION_NAME = "files"
files_collection: AsyncCollection = database[COLLECTION_NAME]


async def ensure_indexes() -> None:
    await files_collection.create_index("expires_at", expireAfterSeconds=0)
    await files_collection.create_index("status")
