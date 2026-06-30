const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
const REQUEST_TIMEOUT_MS = 15_000

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function apiUrl(path) {
  return `${API_BASE}${path}`
}

export async function apiRequest(path, options = {}) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const externalSignal = options.signal
  const abortFromExternal = () => controller.abort()
  externalSignal?.addEventListener('abort', abortFromExternal, { once: true })

  try {
    const response = await fetch(apiUrl(path), {
      ...options,
      signal: controller.signal,
    })

    if (response.status === 204) return null

    const contentType = response.headers.get('content-type') || ''
    const body = contentType.includes('application/json')
      ? await response.json()
      : await response.text()

    if (!response.ok) {
      const message = typeof body === 'object' ? body.detail : body
      throw new ApiError(message || `Request failed with status ${response.status}.`, response.status)
    }
    return body
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.')
    }
    if (error instanceof ApiError) throw error
    throw new ApiError('Could not connect to the server.')
  } finally {
    clearTimeout(timeoutId)
    externalSignal?.removeEventListener('abort', abortFromExternal)
  }
}

export function deleteFileKeepalive(fileId) {
  return fetch(apiUrl(`/${fileId}`), {
    method: 'DELETE',
    keepalive: true,
  }).catch(() => undefined)
}
