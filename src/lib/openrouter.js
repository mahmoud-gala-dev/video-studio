// OpenRouter client: models, chat (streaming), Responses API, Images API, key status.
// The API key lives only in this browser's localStorage and is sent only to openrouter.ai.

export const OR_BASE = 'https://openrouter.ai/api/v1';

const APP_REFERER = 'https://mahmoud-gala-dev.github.io/video-studio/';
const APP_TITLE = 'Video Studio';

function baseHeaders(key) {
  const h = {
    'Content-Type': 'application/json',
    'X-Title': APP_TITLE,
    'HTTP-Referer': typeof location !== 'undefined' ? location.href.split('?')[0] : APP_REFERER,
  };
  if (key) h.Authorization = `Bearer ${key}`;
  return h;
}

export class ORError extends Error {
  constructor(message, opts = {}) {
    super(message);
    this.name = 'ORError';
    this.status = opts.status || 0;
    this.code = opts.code || opts.status || 0;
    this.type = opts.type || '';
    this.body = opts.body || '';
    this.retryAfter = opts.retryAfter || 0;
    this.model = opts.model || '';
    this.retryable = opts.retryable != null ? opts.retryable : isRetryableStatus(this.status);
  }
}

export function isRetryableStatus(status) {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

function retryAfterSeconds(headers) {
  if (!headers || !headers.get) return 0;
  const ra = headers.get('retry-after');
  if (ra) {
    const n = Number(ra);
    if (!Number.isNaN(n)) return n;
    const d = Date.parse(ra);
    if (!Number.isNaN(d)) return Math.max(0, Math.round((d - Date.now()) / 1000));
  }
  const reset = headers.get('x-ratelimit-reset');
  if (reset) {
    const n = Number(reset);
    if (!Number.isNaN(n) && n > 1e12) return Math.max(0, Math.round((n - Date.now()) / 1000));
  }
  return 0;
}

async function readError(res) {
  let body = '';
  try {
    body = await res.text();
  } catch (e) {
    body = '';
  }
  let parsed = null;
  try {
    parsed = JSON.parse(body);
  } catch (e) {
    parsed = null;
  }
  const err = parsed && (parsed.error || parsed);
  const message =
    (err && (err.message || (typeof err === 'string' ? err : ''))) || `HTTP ${res.status}`;
  const type = (err && err.metadata && err.metadata.error_type) || (err && err.type) || '';
  return new ORError(message, {
    status: res.status,
    code: (err && err.code) || res.status,
    type,
    body,
    retryAfter: retryAfterSeconds(res.headers),
    retryable: isRetryableStatus(res.status),
  });
}

/* ------------------------------------------------------------------ models */

const MODELS_CACHE_KEY = 'vs.models.cache.v1';
const IMAGE_MODELS_CACHE_KEY = 'vs.imagemodels.cache.v1';
const CACHE_TTL = 1000 * 60 * 60 * 6;

function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || !Array.isArray(obj.data)) return null;
    return obj;
  } catch (e) {
    return null;
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch (e) {
    /* storage full: ignore */
  }
}

export function cachedModels() {
  const c = readCache(MODELS_CACHE_KEY);
  return c ? { data: c.data, ts: c.ts } : null;
}

export function cachedImageModels() {
  const c = readCache(IMAGE_MODELS_CACHE_KEY);
  return c ? { data: c.data, ts: c.ts } : null;
}

export async function fetchModels({ force = false, signal } = {}) {
  const cache = readCache(MODELS_CACHE_KEY);
  if (!force && cache && Date.now() - cache.ts < CACHE_TTL) {
    return { data: cache.data, ts: cache.ts, cached: true };
  }
  let res;
  try {
    res = await fetch(`${OR_BASE}/models`, { headers: baseHeaders(), signal });
  } catch (e) {
    if (cache) return { data: cache.data, ts: cache.ts, cached: true, offline: true };
    throw new ORError(String(e && e.message ? e.message : e), { status: 0 });
  }
  if (!res.ok) {
    const err = await readError(res);
    if (cache) return { data: cache.data, ts: cache.ts, cached: true, staleError: err.message };
    throw err;
  }
  const json = await res.json();
  const data = Array.isArray(json.data) ? json.data : [];
  writeCache(MODELS_CACHE_KEY, data);
  return { data, ts: Date.now(), cached: false };
}

export async function fetchImageModels({ force = false, signal } = {}) {
  const cache = readCache(IMAGE_MODELS_CACHE_KEY);
  if (!force && cache && Date.now() - cache.ts < CACHE_TTL) {
    return { data: cache.data, ts: cache.ts, cached: true };
  }
  try {
    const res = await fetch(`${OR_BASE}/images/models`, { headers: baseHeaders(), signal });
    if (!res.ok) throw await readError(res);
    const json = await res.json();
    const data = Array.isArray(json.data) ? json.data : [];
    writeCache(IMAGE_MODELS_CACHE_KEY, data);
    return { data, ts: Date.now(), cached: false };
  } catch (e) {
    if (cache) return { data: cache.data, ts: cache.ts, cached: true, staleError: String(e.message || e) };
    throw e;
  }
}

const priceNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function modelInfo(m) {
  const arch = m.architecture || {};
  const input = Array.isArray(arch.input_modalities) ? arch.input_modalities : [];
  const output = Array.isArray(arch.output_modalities) ? arch.output_modalities : [];
  const pricing = m.pricing || {};
  const promptPrice = priceNum(pricing.prompt);
  const completionPrice = priceNum(pricing.completion);
  const free =
    (promptPrice === 0 && (completionPrice === 0 || completionPrice === null)) ||
    /:free$/.test(m.id || '');
  const params = Array.isArray(m.supported_parameters) ? m.supported_parameters : [];
  return {
    id: m.id,
    name: m.name || m.id,
    ctx: m.context_length || 0,
    promptPrice,
    completionPrice,
    free,
    input,
    output,
    hasVideo: input.includes('video'),
    hasImage: input.includes('image'),
    hasAudio: input.includes('audio'),
    hasFile: input.includes('file'),
    textOut: output.length === 0 || output.includes('text'),
    imageOut: output.includes('image'),
    jsonMode: params.includes('response_format') || params.includes('structured_outputs'),
    maxOut: (m.top_provider && m.top_provider.max_completion_tokens) || 0,
    description: m.description || '',
  };
}

export function formatPrice(info) {
  if (!info) return '';
  if (info.free) return 'free';
  const p = info.promptPrice;
  if (p == null) return '';
  // price per million tokens
  const perM = p * 1e6;
  if (perM < 0.01) return `$${perM.toFixed(3)}/M`;
  if (perM < 1) return `$${perM.toFixed(2)}/M`;
  return `$${perM.toFixed(perM < 10 ? 1 : 0)}/M`;
}

/* -------------------------------------------------------------------- key */

export async function keyInfo(key, { signal } = {}) {
  const res = await fetch(`${OR_BASE}/key`, { headers: baseHeaders(key), signal });
  if (!res.ok) throw await readError(res);
  const json = await res.json();
  return json.data || json;
}

/* ------------------------------------------------------------------ chat */

function sseChunks(buffer, onEvent) {
  // returns leftover buffer
  const parts = buffer.split('\n');
  const rest = parts.pop() || '';
  for (const line of parts) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(':')) continue;
    if (!trimmed.startsWith('data:')) continue;
    const payload = trimmed.slice(5).trim();
    if (payload === '[DONE]') {
      onEvent({ done: true });
      continue;
    }
    try {
      onEvent({ data: JSON.parse(payload) });
    } catch (e) {
      /* partial json: ignore */
    }
  }
  return rest;
}

export function buildChatBody({ model, messages, temperature, maxTokens, stream, jsonMode, info }) {
  const body = { model, messages, stream: !!stream };
  if (typeof temperature === 'number') body.temperature = temperature;
  if (maxTokens) body.max_tokens = maxTokens;
  if (jsonMode) body.response_format = { type: 'json_object' };
  if (info && info.maxOut && maxTokens && maxTokens > info.maxOut) body.max_tokens = info.maxOut;
  return body;
}

/**
 * Streaming chat completion. Calls onDelta(text) as tokens arrive.
 * Falls back to a non-streaming request when a provider streams nothing.
 */
export async function chatStream({
  key,
  model,
  messages,
  temperature,
  maxTokens,
  jsonMode = false,
  info = null,
  signal,
  onDelta,
  onStatus,
}) {
  const body = buildChatBody({ model, messages, temperature, maxTokens, stream: true, jsonMode, info });
  if (onStatus) onStatus('connecting');
  let res;
  try {
    res = await fetch(`${OR_BASE}/chat/completions`, {
      method: 'POST',
      headers: baseHeaders(key),
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    throw new ORError(String((e && e.message) || e), { status: 0 });
  }
  if (!res.ok) throw await readError(res);
  if (onStatus) onStatus('streaming');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let usage = null;
  let provider = '';
  let servedModel = model;
  let finish = '';

  const handle = (evt) => {
    if (evt.done) return;
    const d = evt.data;
    if (!d) return;
    if (d.error) {
      const err = new ORError(d.error.message || 'stream error', {
        status: (d.error.code && Number(d.error.code)) || 0,
        code: d.error.code,
        retryable: false,
      });
      throw err;
    }
    if (d.provider) provider = d.provider;
    if (d.model) servedModel = d.model;
    if (d.usage) usage = d.usage;
    const choice = d.choices && d.choices[0];
    if (!choice) return;
    if (choice.finish_reason) finish = choice.finish_reason;
    if (choice.finish_reason === 'error') {
      throw new ORError('stream finished with an error', { status: 0, retryable: true });
    }
    const delta = choice.delta || {};
    const piece =
      (typeof delta.content === 'string' && delta.content) ||
      (Array.isArray(delta.content)
        ? delta.content.map((p) => (typeof p === 'string' ? p : p.text || '')).join('')
        : '');
    if (piece) {
      text += piece;
      if (onDelta) onDelta(piece, text);
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = sseChunks(buffer, handle);
  }
  if (buffer.trim()) sseChunks(buffer + '\n', handle);

  if (!text.trim()) {
    // Some providers answer a streaming request with an empty stream.
    const fallback = await chat({ key, model, messages, temperature, maxTokens, jsonMode, info, signal });
    return fallback;
  }
  return { text, usage, provider, model: servedModel, finish };
}

/** Non-streaming chat completion. */
export async function chat({ key, model, messages, temperature, maxTokens, jsonMode = false, info = null, signal }) {
  const body = buildChatBody({ model, messages, temperature, maxTokens, stream: false, jsonMode, info });
  let res;
  try {
    res = await fetch(`${OR_BASE}/chat/completions`, {
      method: 'POST',
      headers: baseHeaders(key),
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    throw new ORError(String((e && e.message) || e), { status: 0 });
  }
  if (!res.ok) throw await readError(res);
  const json = await res.json();
  if (json.error) {
    throw new ORError(json.error.message || 'request error', {
      status: Number(json.error.code) || 0,
      retryable: false,
    });
  }
  const choice = (json.choices && json.choices[0]) || {};
  const msg = choice.message || {};
  let text = '';
  if (typeof msg.content === 'string') text = msg.content;
  else if (Array.isArray(msg.content)) {
    text = msg.content.map((p) => (typeof p === 'string' ? p : p.text || '')).join('');
  }
  if (!text && typeof msg.reasoning === 'string') text = msg.reasoning;
  return {
    text,
    usage: json.usage || null,
    provider: json.provider || '',
    model: json.model || model,
    finish: choice.finish_reason || '',
  };
}

/* --------------------------------------------------------- responses API */

/** Build a Responses-API input array from parts. */
export function responsesInput({ text, images = [], videos = [], audios = [] }) {
  const content = [{ type: 'input_text', text }];
  for (const url of images) content.push({ type: 'input_image', image_url: url });
  for (const url of videos) content.push({ type: 'input_video', video_url: url });
  for (const a of audios) content.push({ type: 'input_audio', input_audio: { data: a.data, format: a.format } });
  return [{ role: 'user', content }];
}

function extractResponsesText(json) {
  if (!json) return '';
  if (typeof json.output_text === 'string' && json.output_text) return json.output_text;
  let text = '';
  const out = Array.isArray(json.output) ? json.output : [];
  for (const item of out) {
    const content = (item && item.content) || [];
    for (const part of content) {
      if (!part) continue;
      if (typeof part.text === 'string') text += part.text;
      else if (part.type === 'output_text' && typeof part.text === 'string') text += part.text;
    }
  }
  if (!text && typeof json.text === 'string') text = json.text;
  return text;
}

/** Responses API call (used for video / audio inputs, per OpenRouter docs). */
export async function responses({ key, model, input, temperature, maxTokens, signal, instructions }) {
  const body = { model, input };
  if (instructions) body.instructions = instructions;
  if (typeof temperature === 'number') body.temperature = temperature;
  if (maxTokens) body.max_tokens = maxTokens;
  let res;
  try {
    res = await fetch(`${OR_BASE}/responses`, {
      method: 'POST',
      headers: baseHeaders(key),
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    throw new ORError(String((e && e.message) || e), { status: 0 });
  }
  if (!res.ok) throw await readError(res);
  const json = await res.json();
  if (json.error) {
    throw new ORError(json.error.message || 'request error', { status: Number(json.error.code) || 0 });
  }
  return { text: extractResponsesText(json), usage: json.usage || null, model: json.model || model, raw: json };
}

/* ------------------------------------------------------------- images */

export async function generateImage({ key, model, prompt, aspectRatio = '16:9', signal }) {
  const body = { model, prompt, n: 1 };
  if (aspectRatio) body.aspect_ratio = aspectRatio;
  let res;
  try {
    res = await fetch(`${OR_BASE}/images`, {
      method: 'POST',
      headers: baseHeaders(key),
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    throw new ORError(String((e && e.message) || e), { status: 0 });
  }
  if (!res.ok) throw await readError(res);
  const json = await res.json();
  if (json.error) throw new ORError(json.error.message || 'image error', { status: 0 });
  const first = (json.data && json.data[0]) || {};
  if (first.b64_json) {
    const mime = first.media_type || first.mime_type || 'image/png';
    return { dataUrl: `data:${mime};base64,${first.b64_json}`, raw: json };
  }
  if (first.url) return { dataUrl: first.url, url: first.url, raw: json };
  throw new ORError('no image returned', { status: 0 });
}

/* ------------------------------------------------------------- helpers */

/** Try each model in order; returns the first success, rethrows a summary when all fail. */
export async function runChain(models, fn, { onAttempt } = {}) {
  const attempts = [];
  let lastErr = null;
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    if (!model) continue;
    if (onAttempt) onAttempt(model, i);
    try {
      const out = await fn(model);
      return { ...out, model };
    } catch (e) {
      lastErr = e;
      const retryable = e && e.retryable !== false;
      attempts.push({ model, message: e && e.message ? e.message : String(e), status: e && e.status });
      if (!retryable || i === models.length - 1) break;
      if (e && e.retryAfter) await sleep(Math.min(e.retryAfter, 8) * 1000);
    }
  }
  const err = lastErr || new ORError('no model selected', { status: 0 });
  err.attempts = attempts;
  throw err;
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/* --------------------------------------------------------- JSON parsing */

/** Pull the first balanced JSON value out of a model reply and parse it. */
export function extractJson(text) {
  if (!text || typeof text !== 'string') return null;
  let s = text.trim();
  // drop code fences
  s = s.replace(/^\uFEFF/, '');
  const fence = s.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (fence && fence[1] && fence[1].trim()) {
    const inner = tryParse(fence[1]);
    if (inner) return inner;
  }
  const direct = tryParse(s);
  if (direct) return direct;

  const candidates = [];
  for (const open of ['{', '[']) {
    const start = s.indexOf(open);
    if (start >= 0) {
      const end = balancedEnd(s, start);
      if (end > start) candidates.push(s.slice(start, end + 1));
    }
  }
  candidates.sort((a, b) => b.length - a.length);
  for (const c of candidates) {
    const parsed = tryParse(c);
    if (parsed) return parsed;
  }
  // last resort: repair trailing commas / smart quotes in the largest object
  for (const c of candidates) {
    const repaired = c
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/(\r\n|\n|\r)/g, ' ');
    const parsed = tryParse(repaired);
    if (parsed) return parsed;
  }
  return null;
}

function tryParse(str) {
  try {
    const v = JSON.parse(str);
    return v && typeof v === 'object' ? v : null;
  } catch (e) {
    return null;
  }
}

function balancedEnd(s, start) {
  const open = s[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i += 1) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Human message for an error, in the UI language. */
export function errorText(e, lang) {
  const ar = lang === 'ar';
  const status = (e && e.status) || 0;
  const raw = (e && e.message) || String(e);
  if (e && e.name === 'AbortError') return ar ? 'تم الإيقاف.' : 'Stopped.';
  if (!status) {
    return ar
      ? `تعذر الوصول إلى OpenRouter. تحقق من الاتصال بالإنترنت. (${raw})`
      : `Could not reach OpenRouter. Check your connection. (${raw})`;
  }
  if (status === 401) {
    return ar
      ? 'المفتاح غير صالح أو منتهي. افتح الإعدادات والصق مفتاح OpenRouter من جديد.'
      : 'The API key is invalid or expired. Open Settings and paste your OpenRouter key again.';
  }
  if (status === 402) {
    return ar
      ? 'لا يوجد رصيد كافٍ في حساب OpenRouter لهذا الطلب. جرّب نموذجًا مجانيًا أو أضف رصيدًا.'
      : 'Not enough OpenRouter credits for this request. Use a free model or add credits.';
  }
  if (status === 403) {
    return ar ? `ميزانية الحساب أو المفتاح منعت الطلب. (${raw})` : `A budget on the account or key blocked the request. (${raw})`;
  }
  if (status === 404) {
    return ar
      ? `النموذج غير متاح الآن (قد يكون أُزيل). اضغط تحديث قائمة النماذج واختر غيره. (${raw})`
      : `This model is not available right now (it may have been removed). Refresh the model list and pick another. (${raw})`;
  }
  if (status === 429) {
    return ar
      ? 'تجاوزت حد الطلبات. النماذج المجانية تسمح بـ20 طلبًا في الدقيقة و50 طلبًا يوميًا (أو 1000 بعد شراء 10 كريدت). انتظر قليلًا أو جرّب نموذجًا آخر.'
      : 'Rate limit hit. Free models allow 20 requests/minute and 50/day (1000/day after 10 credits purchased). Wait a moment or try another model.';
  }
  if (status >= 500) {
    return ar ? `خطأ من مزوّد النموذج. جرّب مرة أخرى أو نموذجًا آخر. (${raw})` : `The model provider returned an error. Retry or pick another model. (${raw})`;
  }
  return raw;
}
