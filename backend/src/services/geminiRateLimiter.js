const RPM = parseInt(process.env.GEMINI_RPM || '6', 10);
const WINDOW_MS = 60_000;
const MIN_INTERVAL_MS = parseInt(process.env.GEMINI_MIN_INTERVAL_MS || '6000', 10);
const COOLDOWN_MS = parseInt(process.env.GEMINI_COOLDOWN_MS || '60000', 10);

const timestamps = [];
let lastRequestAt = 0;
let cooldownUntil = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getGeminiRateLimitConfig() {
  return {
    requestsPerMinute: RPM,
    minIntervalMs: MIN_INTERVAL_MS,
    cooldownMs: COOLDOWN_MS,
    inCooldown: isGeminiInCooldown(),
    cooldownRemainingSec: isGeminiInCooldown()
      ? Math.ceil((cooldownUntil - Date.now()) / 1000)
      : 0,
  };
}

export function isGeminiInCooldown() {
  return Date.now() < cooldownUntil;
}

export function setGeminiCooldown(ms = COOLDOWN_MS) {
  cooldownUntil = Date.now() + ms;
}

export async function acquireGeminiSlot() {
  if (isGeminiInCooldown()) {
    const err = new Error('GEMINI_COOLDOWN');
    err.cooldownSec = Math.ceil((cooldownUntil - Date.now()) / 1000);
    throw err;
  }

  const now = Date.now();
  const sinceLast = now - lastRequestAt;
  if (lastRequestAt > 0 && sinceLast < MIN_INTERVAL_MS) {
    await sleep(MIN_INTERVAL_MS - sinceLast);
  }

  const windowStart = Date.now();
  while (timestamps.length > 0 && windowStart - timestamps[0] >= WINDOW_MS) {
    timestamps.shift();
  }

  if (timestamps.length >= RPM) {
    const waitMs = WINDOW_MS - (windowStart - timestamps[0]) + 100;
    console.warn(`Gemini throttle: waiting ${Math.ceil(waitMs / 1000)}s (${RPM} req/min)`);
    await sleep(waitMs);
    return acquireGeminiSlot();
  }

  timestamps.push(Date.now());
  lastRequestAt = Date.now();
}

export function parseRetryDelayMs(errorBody) {
  try {
    const parsed = typeof errorBody === 'string' ? JSON.parse(errorBody) : errorBody;
    const details = parsed?.error?.details || [];
    for (const d of details) {
      if (d['@type']?.includes('RetryInfo') && d.retryDelay) {
        const sec = parseFloat(String(d.retryDelay).replace('s', ''));
        if (!Number.isNaN(sec)) return Math.ceil(sec * 1000);
      }
    }
    const msg = parsed?.error?.message || '';
    const match = msg.match(/retry in ([\d.]+)s/i);
    if (match) return Math.ceil(parseFloat(match[1]) * 1000);
  } catch {
    /* ignore */
  }
  return null;
}

export function isRateLimitError(status, errorBody) {
  if (status === 429) return true;
  try {
    const parsed = typeof errorBody === 'string' ? JSON.parse(errorBody) : errorBody;
    return parsed?.error?.status === 'RESOURCE_EXHAUSTED' || parsed?.error?.code === 429;
  } catch {
    return false;
  }
}
