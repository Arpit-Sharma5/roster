import pytest
from fastapi import HTTPException

from app.server import parse_object_id, serialize_file


def test_parse_object_id_rejects_malformed_id():
    with pytest.raises(HTTPException) as exc_info:
        parse_object_id("not-an-object-id")

    assert exc_info.value.status_code == 400


def test_serialize_file_does_not_expose_internal_fields():
    document = {
        "_id": parse_object_id("507f1f77bcf86cd799439011"),
        "name": "resume.pdf",
        "status": "queued",
        "internal": "secret",
    }

    response = serialize_file(document)

    assert response["_id"] == "507f1f77bcf86cd799439011"
    assert "internal" not in response
