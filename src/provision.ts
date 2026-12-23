import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js'
import { db, supabaseUrl } from './db'

const functionName = 'mediflow-provision'

async function readFailure(response: Response) {
  const body: unknown = await response.clone().json().catch(() => null)
  const payload = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  const message = [payload.message, payload.error, payload.msg].find((value): value is string => typeof value === 'string' && value.trim().length > 0)
  const code = typeof payload.code === 'string' ? payload.code : response.headers.get('sb-error-code')
  const stage = typeof payload.stage === 'string' ? `${payload.stage} : ` : ''
  const status = `HTTP ${response.status}${code ? ` · ${code}` : ''}`
  const deployment = response.status === 404 && code === 'NOT_FOUND' ? ' Déployez la fonction mediflow-provision sur ce projet Supabase.' : ''
  return `${stage}${message ? `${message} (${status})` : status}.${deployment}`
}

export async function provisionCabinet(fields: Record<string, FormDataEntryValue>): Promise<string | null> {
  const { error } = await db.functions.invoke(functionName, { body: fields })
  if (!error) return null
  if ((error instanceof FunctionsHttpError || error instanceof FunctionsRelayError) && error.context instanceof Response) {
    return readFailure(error.context)
  }
  if (error instanceof FunctionsFetchError) {
    // A missing function can fail CORS preflight before invoke exposes an HTTP response.
    // An unauthenticated GET has no credentials, patient data or side effects.
    const probe = await fetch(`${supabaseUrl}/functions/v1/${functionName}`, {
      credentials: 'omit',
      signal: AbortSignal.timeout(4000),
    }).catch(() => null)
    if (probe?.status === 404) return readFailure(probe)
  }
  return error.message
}
