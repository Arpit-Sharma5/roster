import os
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from bson import ObjectId
from fastapi import FastAPI, File, HTTPException, Path, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pymongo import ReturnDocument
from rq.command import send_stop_job_command
from rq.exceptions import NoSuchJobError
from rq.job import Job

from .config import get_settings
from .db.client import mongo_client
from .db.collections.files import ensure_indexes, files_collection
from .queue.q import q
from .queue.workers import process_file
from .statuses import CANCELLED, QUEUED, SAVING, TERMINAL_STATUSES
from .utils.file import (
    InvalidPDFError,
    UploadTooLargeError,
    remove_tree,
    safe_display_name,
    save_pdf_upload,
)

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    await ensure_indexes()
    yield
    await mongo_client.close()


app = FastAPI(
    title="Roster API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type"],
)


def parse_object_id(file_id: str) -> ObjectId:
    if not ObjectId.is_valid(file_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file ID.",
        )
    return ObjectId(file_id)


def serialize_file(document: dict) -> dict:
    return {
        "_id": str(document["_id"]),
        "name": document["name"],
        "status": document["status"],
        "result": document.get("result"),
        "extracted_data": document.get("extracted_data"),
        "created_at": document.get("created_at"),
        "expires_at": document.get("expires_at"),
    }


async def get_document_or_404(file_id: str) -> dict:
    document = await files_collection.find_one({"_id": parse_object_id(file_id)})
    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found.",
        )
    return document


def stop_queued_job(file_id: str) -> None:
    try:
        job = Job.fetch(file_id, connection=q.connection)
        job_status = job.get_status(refresh=True)
        if job_status == "started":
            send_stop_job_command(q.connection, file_id)
        elif job_status not in {"finished", "failed", "canceled", "stopped"}:
            job.cancel()
    except NoSuchJobError:
        return


def remove_job_files(file_id: str) -> None:
    remove_tree(os.path.join(settings.upload_root, file_id))
    remove_tree(os.path.join(settings.upload_root, "images", file_id))


@app.get("/")
async def root():
    return {"name": "Roster API", "status": "healthy"}


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.get("/ready")
async def readiness():
    try:
        await mongo_client.admin.command("ping")
        await run_in_threadpool(q.connection.ping)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="A required service is unavailable.",
        ) from exc
    return {"status": "ready"}


@app.post("/upload", status_code=status.HTTP_202_ACCEPTED)
async def upload_file(file: UploadFile = File(...)):
    display_name = safe_display_name(file.filename)
    if not display_name.lower().endswith(".pdf"):
        await file.close()
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF files are supported.",
        )

    accepted_types = {"application/pdf", "application/octet-stream", ""}
    if (file.content_type or "") not in accepted_types:
        await file.close()
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF files are supported.",
        )

    now = datetime.now(timezone.utc)
    document = {
        "name": display_name,
        "status": SAVING,
        "created_at": now,
        "updated_at": now,
        "expires_at": now + timedelta(seconds=settings.record_ttl_seconds),
    }
    insert_result = await files_collection.insert_one(document)
    file_id = str(insert_result.inserted_id)
    upload_dir = os.path.join(settings.upload_root, file_id)
    file_path = os.path.join(upload_dir, "resume.pdf")

    try:
        await save_pdf_upload(file, file_path, settings.max_upload_bytes)
    except UploadTooLargeError as exc:
        await files_collection.delete_one({"_id": insert_result.inserted_id})
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except InvalidPDFError as exc:
        await files_collection.delete_one({"_id": insert_result.inserted_id})
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        await files_collection.delete_one({"_id": insert_result.inserted_id})
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The upload could not be saved.",
        ) from exc

    await files_collection.update_one(
        {"_id": insert_result.inserted_id},
        {"$set": {"status": QUEUED, "updated_at": datetime.now(timezone.utc)}},
    )

    try:
        await run_in_threadpool(
            q.enqueue,
            process_file,
            file_id,
            file_path,
            job_id=file_id,
            job_timeout=settings.job_timeout_seconds,
            result_ttl=0,
            failure_ttl=settings.record_ttl_seconds,
        )
    except Exception as exc:
        remove_job_files(file_id)
        await files_collection.delete_one({"_id": insert_result.inserted_id})
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The processing queue is unavailable.",
        ) from exc

    return {"file_id": file_id, "status": QUEUED}


@app.get("/{file_id}")
async def get_file_by_id(
    file_id: str = Path(..., description="ID of the uploaded file"),
):
    return serialize_file(await get_document_or_404(file_id))


@app.post("/{file_id}/cancel")
async def cancel_file_roast(
    file_id: str = Path(..., description="ID of the file to cancel"),
):
    object_id = parse_object_id(file_id)
    now = datetime.now(timezone.utc)
    document = await files_collection.find_one_and_update(
        {"_id": object_id, "status": {"$nin": list(TERMINAL_STATUSES)}},
        {"$set": {"status": CANCELLED, "updated_at": now}},
        return_document=ReturnDocument.AFTER,
    )

    if document is None:
        existing = await get_document_or_404(file_id)
        return {"status": existing["status"]}

    await run_in_threadpool(stop_queued_job, file_id)
    remove_job_files(file_id)
    return {"status": CANCELLED}


@app.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    file_id: str = Path(..., description="ID of the file to delete"),
):
    object_id = parse_object_id(file_id)
    document = await files_collection.find_one_and_delete({"_id": object_id})
    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found.",
        )

    await run_in_threadpool(stop_queued_job, file_id)
    remove_job_files(file_id)
    return None
