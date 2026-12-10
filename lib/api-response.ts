export type ApiJson<T = Record<string, unknown>> = {
  success?: boolean
  message?: string
  data?: T
}

/** Parse API JSON even when nginx/Next return an HTML error page. */
export async function readApiJson<T = Record<string, unknown>>(response: Response): Promise<ApiJson<T>> {
  const raw = await response.text()
  const trimmed = raw.trim()
  if (!trimmed) {
    return {
      success: false,
      message: response.status === 413
        ? 'The uploaded file is too large for the server. Use a PDF under 20MB, or ask the site admin to raise the upload limit.'
        : 'Empty response from the server. Please try again.',
    }
  }
  try {
    return JSON.parse(trimmed) as ApiJson<T>
  } catch {
    if (response.status === 413 || /413|Request Entity Too Large/i.test(trimmed)) {
      return {
        success: false,
        message: 'The uploaded file is too large for the server (current limit is about 1MB). Compress the PDF or email the brochure separately and submit without the file.',
      }
    }
    if (/<!DOCTYPE|<html/i.test(trimmed)) {
      return {
        success: false,
        message: response.ok
          ? 'The server returned an unexpected page. Please try again.'
          : `Could not submit (HTTP ${response.status}). Please try again in a moment.`,
      }
    }
    return { success: false, message: trimmed.slice(0, 180) || 'Could not submit' }
  }
}
