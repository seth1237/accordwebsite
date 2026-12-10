import { NextResponse } from 'next/server'
import { accordApiPath } from '@/lib/backend-url'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 120

async function proxy(request: Request, context: { params: Promise<{ path?: string[] }> }) {
  try {
    const { path } = await context.params
    const suffix = path?.length ? `/api/${path.join('/')}` : '/api'
    const incoming = new URL(request.url)
    const target = new URL(accordApiPath(suffix))
    target.search = incoming.search

    const headers = new Headers(request.headers)
    headers.delete('host')
    headers.delete('connection')
    headers.delete('content-length')

    const method = request.method.toUpperCase()
    const body = method === 'GET' || method === 'HEAD' ? undefined : await request.arrayBuffer()
    const response = await fetch(target, {
      method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(120_000),
    })

    const outbound = new Headers(response.headers)
    outbound.delete('content-encoding')
    outbound.delete('transfer-encoding')
    const payload = await response.arrayBuffer()
    const contentType = outbound.get('content-type') || ''
    if (contentType.includes('text/html') || (payload.byteLength && new TextDecoder().decode(payload.slice(0, 32)).includes('<html'))) {
      const text = new TextDecoder().decode(payload)
      const tooLarge = response.status === 413 || /Request Entity Too Large/i.test(text)
      return NextResponse.json(
        {
          success: false,
          message: tooLarge
            ? 'The uploaded file is too large for the server. Compress the PDF under 20MB or submit without the file for now.'
            : `Upstream error (HTTP ${response.status}). Please try again.`,
        },
        { status: tooLarge ? 413 : response.status || 502 },
      )
    }
    return new NextResponse(payload, { status: response.status, headers: outbound })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not reach the API'
    return NextResponse.json({ success: false, message }, { status: 502 })
  }
}

export const GET = proxy
export const POST = proxy
export const PATCH = proxy
export const PUT = proxy
export const DELETE = proxy
export const OPTIONS = proxy
