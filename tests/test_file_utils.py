from io import BytesIO

import pytest
from starlette.datastructures import Headers, UploadFile

from app.utils.file import (
    InvalidPDFError,
    UploadTooLargeError,
    safe_display_name,
    save_pdf_upload,
)


def make_upload(content: bytes, filename: str = "resume.pdf") -> UploadFile:
    return UploadFile(
        file=BytesIO(content),
        filename=filename,
        headers=Headers({"content-type": "application/pdf"}),
    )


def test_safe_display_name_removes_path_components():
    assert safe_display_name("../../private/resume.pdf") == "resume.pdf"
    assert safe_display_name(None) == "resume.pdf"


@pytest.mark.asyncio
async def test_save_pdf_upload_streams_valid_pdf(tmp_path):
    destination = tmp_path / "upload" / "resume.pdf"
    content = b"%PDF-1.7\nsmall test document"

    size = await save_pdf_upload(make_upload(content), str(destination), 1024)

    assert size == len(content)
    assert destination.read_bytes() == content


@pytest.mark.asyncio
async def test_save_pdf_upload_rejects_non_pdf_and_cleans_directory(tmp_path):
    destination = tmp_path / "upload" / "resume.pdf"

    with pytest.raises(InvalidPDFError):
        await save_pdf_upload(make_upload(b"not a pdf"), str(destination), 1024)

    assert not destination.parent.exists()


@pytest.mark.asyncio
async def test_save_pdf_upload_enforces_limit_and_cleans_directory(tmp_path):
    destination = tmp_path / "upload" / "resume.pdf"

    with pytest.raises(UploadTooLargeError):
        await save_pdf_upload(
            make_upload(b"%PDF-" + b"x" * 100),
            str(destination),
            20,
            chunk_size=8,
        )

    assert not destination.parent.exists()
