from app.config import get_settings


def test_settings_parse_limits_and_origins(monkeypatch):
    monkeypatch.setenv("MAX_UPLOAD_BYTES", "2048")
    monkeypatch.setenv("MAX_PDF_PAGES", "4")
    monkeypatch.setenv("CORS_ORIGINS", "https://one.example, https://two.example")
    get_settings.cache_clear()

    settings = get_settings()

    assert settings.max_upload_bytes == 2048
    assert settings.max_pdf_pages == 4
    assert settings.cors_origins == (
        "https://one.example",
        "https://two.example",
    )
    get_settings.cache_clear()


def test_settings_reject_invalid_positive_integer(monkeypatch):
    monkeypatch.setenv("MAX_PDF_PAGES", "0")
    get_settings.cache_clear()

    try:
        get_settings()
    except ValueError as exc:
        assert "MAX_PDF_PAGES must be at least 1" in str(exc)
    else:
        raise AssertionError("Invalid limits must fail during configuration.")
    finally:
        get_settings.cache_clear()
