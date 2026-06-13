'use strict';

const API_URL = 'https://api.openai.com/v1/chat/completions';
const TIMEOUT_MS = 60000;

async function improveMessage({ apiKey, model, systemPrompt, text, temperature, fetchImpl = fetch }) {
  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      code: 'missing_key',
      message: 'No hay API key configurada. Abre los ajustes (⚙) y pega tu clave de OpenAI.',
    };
  }

  const payload = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: text },
    ],
  };
  if (typeof temperature === 'number') payload.temperature = temperature;

  let res;
  try {
    res = await fetchImpl(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return {
      ok: false,
      code: 'network',
      message: 'No se pudo conectar con OpenAI. Revisa tu conexión a internet e inténtalo de nuevo.',
    };
  }

  let data = {};
  try { data = await res.json(); } catch { /* handled below */ }

  if (!res.ok) {
    if (res.status === 401) {
      return { ok: false, code: 'invalid_key', message: 'La API key no es válida. Revísala en los ajustes (⚙).' };
    }
    if (res.status === 429) {
      return { ok: false, code: 'rate_limit', message: 'Límite de uso alcanzado o sin crédito en tu cuenta de OpenAI. Espera un momento o revisa tu plan.' };
    }
    const detail = data && data.error && data.error.message ? ` (${data.error.message})` : '';
    return { ok: false, code: 'api_error', message: `OpenAI devolvió un error${detail}.` };
  }

  const content = data && data.choices && data.choices[0]
    && data.choices[0].message && data.choices[0].message.content;
  if (typeof content !== 'string' || !content.trim()) {
    return { ok: false, code: 'api_error', message: 'OpenAI devolvió una respuesta vacía o inesperada. Inténtalo de nuevo.' };
  }
  return { ok: true, result: content.trim() };
}

module.exports = { improveMessage };
