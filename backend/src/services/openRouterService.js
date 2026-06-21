import { OpenRouter } from '@openrouter/sdk';

let client = null;

function getClient() {
  if (!client) {
    client = new OpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });
  }
  return client;
}

export function getOpenRouterModel() {
  return process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free';
}

export async function callOpenRouter(prompt) {
  const model = getOpenRouterModel();
  const openrouter = getClient();

  const stream = await openrouter.chat.send({
    model,
    messages: [{ role: 'user', content: prompt }],
    stream: true,
    temperature: 0.2,
    max_tokens: 2048,
  });

  let response = '';
  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) response += content;
  }

  if (!response.trim()) {
    throw new Error('OpenRouter returned empty response');
  }

  return { content: response, model };
}
