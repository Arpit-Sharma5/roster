import asyncio
import os
import base64
from datetime import datetime, timezone

from bson import ObjectId
from pdf2image import convert_from_path, pdfinfo_from_path

from ..config import get_settings
from ..db.collections.files import files_collection
from ..services.ai import AIServiceError, extract_resume_data, generate_roast
from ..statuses import (
    CONVERTING,
    EXTRACTING,
    FAILED,
    GENERATING,
    PROCESSED,
    PROCESSING,
)
from ..utils.file import remove_tree


class CancelledError(Exception):
    pass


def encode_image(image_path: str) -> str:
    with open(image_path, "rb") as image_file:
        return base64.b64encode(image_file.read()).decode("utf-8")


async def update_status(
    file_id: str,
    new_status: str,
    extra_fields: dict | None = None,
) -> None:
    """
    Atomically update the job status. If the job was cancelled by the user,
    this function will raise CancelledError to abort the worker immediately.
    """
    update_data = {
        "status": new_status,
        "updated_at": datetime.now(timezone.utc),
    }
    if extra_fields:
        update_data.update(extra_fields)
        
    result = await files_collection.update_one(
        {"_id": ObjectId(file_id), "status": {"$ne": "cancelled"}},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        # Document not found or status was already 'cancelled'
        raise CancelledError(f"Job {file_id} was cancelled or deleted.")


def process_file(file_id: str, file_path: str) -> None:
    """Synchronous RQ entry point."""
    asyncio.run(_process_file(file_id, file_path))


async def _process_file(file_id: str, file_path: str) -> None:
    settings = get_settings()
    images_dir = os.path.join(settings.upload_root, "images", file_id)
    pdf_dir = os.path.dirname(file_path)

    try:
        await update_status(file_id, PROCESSING)

        page_count = int(pdfinfo_from_path(file_path).get("Pages", 0))
        if page_count < 1:
            raise ValueError("The PDF contains no readable pages.")
        if page_count > settings.max_pdf_pages:
            raise ValueError(
                f"The PDF has {page_count} pages; the limit is {settings.max_pdf_pages}."
            )

        await update_status(file_id, CONVERTING)

        pages = convert_from_path(file_path, dpi=150)
        images = []

        for i, page in enumerate(pages):
            image_save_path = os.path.join(images_dir, f"image-{i}.jpg")
            os.makedirs(os.path.dirname(image_save_path), exist_ok=True)
            page.save(image_save_path, "JPEG", quality=85, optimize=True)
            images.append(image_save_path)

        await update_status(file_id, EXTRACTING)

        images_base64 = [encode_image(img) for img in images]
        extracted_data = extract_resume_data(images_base64)

        await update_status(
            file_id,
            GENERATING,
            {"extracted_data": extracted_data.model_dump(mode="json")},
        )

        roast_result = generate_roast(extracted_data)
        await update_status(file_id, PROCESSED, {"result": roast_result})

    except CancelledError:
        print(f"Worker gracefully aborted for cancelled job {file_id}")
    except Exception as e:
        print(f"Worker failed for job {file_id}: {e}")
        user_message = (
            str(e)
            if isinstance(e, (AIServiceError, ValueError))
            else "Processing failed unexpectedly."
        )
        try:
            await files_collection.update_one(
                {"_id": ObjectId(file_id), "status": {"$ne": "cancelled"}},
                {
                    "$set": {
                        "status": FAILED,
                        "result": user_message,
                        "updated_at": datetime.now(timezone.utc),
                    }
                },
            )
        except Exception:
            pass
        raise
    finally:
        print(f"Cleaning up files for job {file_id}")
        remove_tree(pdf_dir)
        remove_tree(images_dir)
