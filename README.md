# Roster

Roster is a private-by-design resume roaster. A React frontend uploads a PDF to
FastAPI, an RQ worker converts the PDF to images, and local Ollama models extract
structured resume data and generate the final roast.

## Architecture

- React 19 and Vite frontend
- FastAPI API
- MongoDB for temporary job state
- Valkey and RQ for background processing
- Poppler and `pdf2image` for PDF conversion
- Ollama with `qwen2.5vl` and `mistral`

MongoDB records expire automatically after `RECORD_TTL_SECONDS` (24 hours by
default). Uploaded PDFs and generated page images are deleted by the worker,
on cancellation, or when the client deletes a result.

## Development

Docker is the supported full-stack development path:

```bash
docker compose up --build
```

The first startup downloads both Ollama models and can take several minutes.

- Frontend: <http://localhost:5173>
- API: <http://localhost:8000>
- API readiness: <http://localhost:8000/ready>

For the Dev Container workflow:

```bash
./start.sh
```

## Production

Create a production environment file:

```bash
cp .env.example .env
```

Set a strong `MONGO_ROOT_PASSWORD`, configure `CORS_ORIGINS` for the public
origin, then run:

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

The frontend listens on `FRONTEND_PORT` (port 80 by default) and proxies `/api`
to FastAPI. API and worker containers share a private upload volume.

## Configuration

Important settings:

| Variable | Default | Purpose |
| --- | --- | --- |
| `MAX_UPLOAD_BYTES` | `10485760` | Maximum PDF size |
| `MAX_PDF_PAGES` | `10` | Maximum pages converted |
| `RECORD_TTL_SECONDS` | `86400` | Temporary MongoDB retention |
| `JOB_TIMEOUT_SECONDS` | `600` | RQ processing timeout |
| `VISION_MODEL` | `qwen2.5vl` | Resume extraction model |
| `TEXT_MODEL` | `mistral` | Roast generation model |

## Verification

```bash
python -m pip install -r requirements-dev.txt
pytest
cd frontend
npm ci
npm run lint
npm run build
```
