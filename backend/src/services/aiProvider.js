import '../config.js';
import {
  buildCodePrompt,
  buildCodePromptForLanguage,
  buildTestPrompt,
  buildConfidencePrompt,
  stripMarkdownFences,
  parseJsonFromResponse,
} from './promptTemplates.js';
import {
  acquireGeminiSlot,
  getGeminiRateLimitConfig,
  isGeminiInCooldown,
  isRateLimitError,
  parseRetryDelayMs,
  setGeminiCooldown,
} from './geminiRateLimiter.js';
import { callOpenRouter } from './openRouterService.js';

let lastProviderWarning = null;

export function consumeProviderWarning() {
  const warning = lastProviderWarning;
  lastProviderWarning = null;
  return warning;
}

const MOCK_CODE_SAMPLES = {
  default: `module.exports = function(input) {
  if (input === null || input === undefined) return null;
  if (Array.isArray(input)) return [...input].reverse();
  if (typeof input === 'string') return input.split('').reverse().join('');
  return input;
};`,
  reverse: `module.exports = function(input) {
  if (!Array.isArray(input)) throw new Error('Input must be an array');
  return input.slice().reverse();
};`,
  sum: `module.exports = function(input) {
  if (!Array.isArray(input)) return 0;
  return input.reduce((a, b) => a + b, 0);
};`,
};

import { buildHeuristicTestCases } from './heuristicTestCases.js';

function detectProvider() {
  const preferred = process.env.AI_PROVIDER;
  if (preferred) return preferred;
  if (process.env.OPENROUTER_API_KEY) return 'openrouter';
  if (process.env.GROQ_API_KEY) return 'groq';
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.OLLAMA_BASE_URL) return 'ollama';
  return 'mock';
}

function buildProviderChain() {
  const preferred = process.env.AI_PROVIDER;
  if (preferred === 'openrouter') {
    return process.env.OPENROUTER_API_KEY ? ['openrouter', 'mock'] : ['mock'];
  }
  if (preferred === 'ollama') {
    return process.env.OLLAMA_BASE_URL ? ['ollama', 'mock'] : ['mock'];
  }

  const providers = [];
  if (process.env.OPENROUTER_API_KEY) providers.push('openrouter');
  if (process.env.GROQ_API_KEY) providers.push('groq');
  if (process.env.GEMINI_API_KEY) providers.push('gemini');
  if (process.env.OLLAMA_BASE_URL) providers.push('ollama');
  providers.push('mock');
  return providers;
}

let activeProvider = detectProvider();
let activeModel = getModelForProvider(activeProvider);

function getEffectiveConfiguredProvider() {
  const chain = buildProviderChain();
  return chain.find((p) => p !== 'mock') ?? 'mock';
}

function getModelForProvider(provider) {
  switch (provider) {
    case 'openrouter':
      return process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free';
    case 'groq':
      return 'llama-3.3-70b-versatile';
    case 'gemini':
      return process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    case 'ollama':
      return process.env.OLLAMA_MODEL || 'codellama';
    case 'mock':
      return 'offline-fallback';
    default:
      return 'unknown';
  }
}

export function getActiveProvider() {
  return activeProvider;
}

export function getActiveModel() {
  return activeModel;
}

export function getProviderInfo() {
  const configuredProvider = getEffectiveConfiguredProvider();
  const configuredModel = getModelForProvider(configuredProvider);
  const info = {
    provider: configuredProvider,
    model: configuredModel,
    lastUsedProvider: activeProvider,
    lastUsedModel: activeModel,
  };
  if (process.env.OPENROUTER_API_KEY) {
    info.openrouter = { model: process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free' };
  }
  if (process.env.GEMINI_API_KEY) {
    info.gemini = getGeminiRateLimitConfig();
  }
  return info;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGroq(prompt) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 2048,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error: ${err}`);
  }
  const data = await res.json();
  return { result: data.choices[0].message.content, model: 'llama-3.3-70b-versatile' };
}

async function callGemini(prompt, attempt = 1) {
  const maxRetries = parseInt(process.env.GEMINI_MAX_RETRIES || '2', 10);
  await acquireGeminiSlot();

  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    if (isRateLimitError(res.status, err) && attempt <= maxRetries) {
      const delay = parseRetryDelayMs(err) || Math.min(60_000, 4000 * 2 ** (attempt - 1));
      console.warn(`Gemini rate limited (attempt ${attempt}/${maxRetries}), retrying in ${Math.ceil(delay / 1000)}s`);
      await sleep(delay);
      return callGemini(prompt, attempt + 1);
    }
    if (isRateLimitError(res.status, err)) {
      const delay = parseRetryDelayMs(err) || 60_000;
      setGeminiCooldown(delay);
      const rateErr = new Error('GEMINI_RATE_LIMIT');
      rateErr.cooldownSec = Math.ceil(delay / 1000);
      throw rateErr;
    }
    throw new Error(`Gemini API error: ${err}`);
  }

  const data = await res.json();
  return { result: data.candidates[0].content.parts[0].text, model };
}

async function callOllama(prompt) {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const model = process.env.OLLAMA_MODEL || 'codellama';
  const res = await fetch(`${baseUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    activeProvider = 'mock';
    throw new Error(`Ollama unavailable, falling back to mock`);
  }
  const data = await res.json();
  return { result: data.response, model };
}

function mockGenerateCode(prompt) {
  const lower = prompt.toLowerCase();
  if (lower.includes('sum') || lower.includes('add')) return MOCK_CODE_SAMPLES.sum;
  if (lower.includes('reverse')) return MOCK_CODE_SAMPLES.reverse;
  return MOCK_CODE_SAMPLES.default;
}

function mockGenerateTests(prompt, _code) {
  return buildHeuristicTestCases(prompt);
}

function mockConfidence(_prompt, _code, passRate) {
  const overconfident = 0.85 + Math.random() * 0.1;
  return { confidence: overconfident, reasoning: 'Mock: AI tends to overestimate correctness' };
}

async function callProvider(prompt, type = 'code') {
  const providers = buildProviderChain();

  for (const provider of providers) {
    try {
      if (provider === 'gemini' && isGeminiInCooldown()) {
        const sec = getGeminiRateLimitConfig().cooldownRemainingSec;
        lastProviderWarning = `Gemini rate limited — using offline fallback. Live AI available again in ~${sec}s.`;
        console.warn(lastProviderWarning);
        continue;
      }

      activeProvider = provider;
      activeModel = getModelForProvider(provider);
      if (provider === 'mock') {
        if (type === 'code') return { result: mockGenerateCode(prompt), provider: 'mock', model: 'offline-fallback' };
        if (type === 'tests') return { result: JSON.stringify(mockGenerateTests(prompt)), provider: 'mock', model: 'offline-fallback' };
        if (type === 'confidence') return { result: JSON.stringify(mockConfidence()), provider: 'mock', model: 'offline-fallback' };
        return { result: '', provider: 'mock', model: 'offline-fallback' };
      }
      if (provider === 'groq') return { ...(await callGroq(prompt)), provider: 'groq' };
      if (provider === 'openrouter') {
        const { content, model } = await callOpenRouter(prompt);
        return { result: content, provider: 'openrouter', model };
      }
      if (provider === 'gemini') return { ...(await callGemini(prompt)), provider: 'gemini' };
      if (provider === 'ollama') return { ...(await callOllama(prompt)), provider: 'ollama' };
    } catch (err) {
      console.warn(`Provider ${provider} failed:`, err.message);
      if (provider === 'gemini' && (err.message === 'GEMINI_RATE_LIMIT' || err.message === 'GEMINI_COOLDOWN')) {
        const sec = err.cooldownSec || getGeminiRateLimitConfig().cooldownRemainingSec || 60;
        lastProviderWarning = `Gemini rate limited — using offline fallback. Live AI available again in ~${sec}s.`;
        continue;
      }
      continue;
    }
  }
  throw new Error('All AI providers failed');
}

export async function generateCodeFromAI(prompt, language = 'javascript') {
  const fullPrompt = buildCodePromptForLanguage(prompt, language);
  const { result, provider, model } = await callProvider(fullPrompt, 'code');
  activeProvider = provider;
  activeModel = model;
  return { code: stripMarkdownFences(result), provider, model, warning: consumeProviderWarning() };
}

export async function generateTestsFromAI(prompt, code) {
  const fullPrompt = buildTestPrompt(prompt, code);
  const { result, provider } = await callProvider(fullPrompt, 'tests');
  activeProvider = provider;
  const warning = consumeProviderWarning();
  try {
    return { testCases: parseJsonFromResponse(result), provider, warning };
  } catch {
    return { testCases: mockGenerateTests(prompt, code), provider: 'mock', warning };
  }
}

export async function getConfidenceFromAI(prompt, code, passRate) {
  if (isGeminiInCooldown() && !process.env.OPENROUTER_API_KEY && !process.env.GROQ_API_KEY) {
    return { ...mockConfidence(prompt, code, passRate), source: 'heuristic' };
  }
  const fullPrompt = buildConfidencePrompt(prompt, code, passRate);
  try {
    const { result } = await callProvider(fullPrompt, 'confidence');
    consumeProviderWarning();
    return parseJsonFromResponse(result);
  } catch {
    return { ...mockConfidence(prompt, code, passRate), source: 'heuristic' };
  }
}
