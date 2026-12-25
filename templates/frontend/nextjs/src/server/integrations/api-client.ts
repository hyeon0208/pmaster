import 'server-only'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

// Only server code calls the API, so the base URL is a server-only variable (no NEXT_PUBLIC_ prefix).
const baseUrl = () => process.env.API_BASE_URL ?? 'http://localhost:8080'

export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`)
  if (!response.ok) throw new ApiError(response.status, `request failed: ${response.status}`)
  return (await response.json()) as T
}
