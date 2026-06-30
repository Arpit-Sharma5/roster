import os
import shutil
from pathlib import Path

import aiofiles
from fastapi import UploadFile


class InvalidPDFError(ValueError):
    pass


class UploadTooLargeError(ValueError):
    pass


def safe_display_name(filename: str | None) -> str:
    name = Path(filename or "resume.pdf").name.strip()
    return name[:255] or "resume.pdf"


async def save_pdf_upload(
    upload: UploadFile,
    path: str,
    max_bytes: int,
    chunk_size: int = 1024 * 1024,
) -> int:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bytes_written = 0
    first_chunk = True

    try:
        async with aiofiles.open(path, "wb") as out_file:
            while chunk := await upload.read(chunk_size):
                if first_chunk:
                    first_chunk = False
                    if not chunk.startswith(b"%PDF-"):
                        raise InvalidPDFError("The uploaded file is not a valid PDF.")

                bytes_written += len(chunk)
                if bytes_written > max_bytes:
                    raise UploadTooLargeError(
                        f"The PDF exceeds the {max_bytes // (1024 * 1024)} MB limit."
                    )
                await out_file.write(chunk)

        if bytes_written == 0:
            raise InvalidPDFError("The uploaded PDF is empty.")
        return bytes_written
    except Exception:
        remove_tree(os.path.dirname(path))
        raise
    finally:
        await upload.close()


def remove_tree(path: str) -> None:
    if os.path.exists(path):
        shutil.rmtree(path, ignore_errors=True)
