# Roster Frontend

The React/Vite client for Roster. During local Vite development, `/api` is
proxied to `http://localhost:8000`. Set `VITE_API_BASE_URL` only when the API is
served from a different origin.

```bash
npm ci
npm run dev
```

Production uses the included multi-stage Dockerfile and Nginx configuration.
