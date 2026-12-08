export class AIConfigurationError extends Error {
  constructor(message = 'AI features are not configured on this server.') {
    super(message)
    this.code = 'AI_NOT_CONFIGURED'
  }
}

export class AIProviderError extends Error {
  constructor(message = 'The configured AI provider could not complete the request.') {
    super(message)
    this.code = 'AI_PROVIDER_UNAVAILABLE'
  }
}

function getOpenAIText(payload) {
  const outputText = payload.output_text
  if (typeof outputText === 'string') return outputText
  for (const item of payload.output ?? []) {
    for (const content of item.content ?? []) {
      if (content.type === 'refusal') throw new AIProviderError('The AI provider declined this request.')
      if (content.type === 'output_text' && typeof content.text === 'string') return content.text
    }
  }
  throw new AIProviderError('The AI provider did not return structured text.')
}

export class OpenAIProvider {
  constructor({ apiKey, model, fetchImpl = fetch }) {
    this.apiKey = apiKey
    this.model = model
    this.fetchImpl = fetchImpl
  }

  async generate({ schemaName, jsonSchema, system, prompt }) {
    if (!this.apiKey) throw new AIConfigurationError('Set OPENAI_API_KEY on the API server to enable this AI feature.')
    let response
    try {
      response = await this.fetchImpl('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({
          model: this.model,
          input: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
          text: { format: { type: 'json_schema', name: schemaName, strict: true, schema: jsonSchema } },
          max_output_tokens: 1800,
        }),
      })
    } catch {
      throw new AIProviderError('The AI provider timed out or could not be reached.')
    }
    if (!response.ok) throw new AIProviderError(`OpenAI returned HTTP ${response.status}.`)
    let payload
    try { payload = await response.json() } catch { throw new AIProviderError('OpenAI returned an invalid response.') }
    try { return JSON.parse(getOpenAIText(payload)) } catch (error) {
      if (error instanceof AIProviderError) throw error
      throw new AIProviderError('OpenAI returned output that was not valid JSON.')
    }
  }
}

export class GeminiProvider {
  constructor({ apiKey, model, fetchImpl = fetch }) {
    this.apiKey = apiKey
    this.model = model
    this.fetchImpl = fetchImpl
  }

  async generate({ jsonSchema, system, prompt }) {
    if (!this.apiKey) throw new AIConfigurationError('Set GEMINI_API_KEY on the API server to enable this AI feature.')
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`
    let response
    try {
      response = await this.fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: jsonSchema, maxOutputTokens: 1800 },
        }),
      })
    } catch {
      throw new AIProviderError('The AI provider timed out or could not be reached.')
    }
    if (!response.ok) throw new AIProviderError(`Gemini returned HTTP ${response.status}.`)
    let payload
    try { payload = await response.json() } catch { throw new AIProviderError('Gemini returned an invalid response.') }
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('')
    if (!text) throw new AIProviderError('Gemini did not return structured text.')
    try { return JSON.parse(text) } catch { throw new AIProviderError('Gemini returned output that was not valid JSON.') }
  }
}

export function createAIProvider(env) {
  if (env.AI_PROVIDER === 'openai') return new OpenAIProvider({ apiKey: env.OPENAI_API_KEY, model: env.OPENAI_MODEL })
  if (env.AI_PROVIDER === 'gemini') return new GeminiProvider({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL })
  return null
}
