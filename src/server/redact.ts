/**
 * Provider errors are echoed to the client so a failed request is diagnosable,
 * but they must never carry the API key. Eleven Data puts it in the query
 * string, and some HTTP clients echo the whole URL in error messages.
 */
export function redactSecrets(message: string, secret?: string): string {
  let result = message;
  if (secret && secret.length >= 4) {
    result = result.split(secret).join("[redacted]");
  }
  return result.replace(/([?&](?:apikey|api_key|token|key)=)[^&\s]+/gi, "$1[redacted]");
}
