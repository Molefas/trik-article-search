import Anthropic from '@anthropic-ai/sdk';

export type LLMProvider = 'openai' | 'anthropic' | 'google';

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  model: string;
}

export interface LLMMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LLMClient {
  provider: LLMProvider;
  complete(messages: LLMMessage[], maxTokens?: number): Promise<string>;
}

// Default models for each provider
const DEFAULT_MODELS: Record<LLMProvider, string> = {
  anthropic: 'claude-sonnet-4-20250514',
  openai: 'gpt-4o-mini',
  google: 'gemini-1.5-flash',
};

function createAnthropicClient(apiKey: string, model?: string): LLMClient {
  const client = new Anthropic({ apiKey });
  const modelId = model || DEFAULT_MODELS.anthropic;

  return {
    provider: 'anthropic',
    async complete(messages: LLMMessage[], maxTokens = 200): Promise<string> {
      const response = await client.messages.create({
        model: modelId,
        max_tokens: maxTokens,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      });
      return response.content[0].type === 'text' ? response.content[0].text.trim() : '';
    },
  };
}

function createOpenAIClient(apiKey: string, model?: string): LLMClient {
  const modelId = model || DEFAULT_MODELS.openai;

  return {
    provider: 'openai',
    async complete(messages: LLMMessage[], maxTokens = 200): Promise<string> {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelId,
          max_tokens: maxTokens,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
      }

      const data = (await response.json()) as {
        choices: Array<{ message: { content: string } }>;
      };
      return data.choices[0]?.message?.content?.trim() ?? '';
    },
  };
}

function createGoogleClient(apiKey: string, model?: string): LLMClient {
  const modelId = model || DEFAULT_MODELS.google;

  return {
    provider: 'google',
    async complete(messages: LLMMessage[], maxTokens = 200): Promise<string> {
      // Convert messages to Gemini format
      const contents = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents,
            generationConfig: {
              maxOutputTokens: maxTokens,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Google API error: ${response.status} ${response.statusText}`);
      }

      const data = (await response.json()) as {
        candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
      };
      return data.candidates[0]?.content?.parts[0]?.text?.trim() ?? '';
    },
  };
}

export interface ConfigGetter {
  get(key: string): string | undefined;
}

export function detectProvider(config: ConfigGetter): LLMConfig | null {
  const anthropicKey = config.get('ANTHROPIC_API_KEY');
  if (anthropicKey) {
    return { provider: 'anthropic', apiKey: anthropicKey, model: DEFAULT_MODELS.anthropic };
  }

  const openaiKey = config.get('OPENAI_API_KEY');
  if (openaiKey) {
    return { provider: 'openai', apiKey: openaiKey, model: DEFAULT_MODELS.openai };
  }

  const googleKey = config.get('GOOGLE_API_KEY');
  if (googleKey) {
    return { provider: 'google', apiKey: googleKey, model: DEFAULT_MODELS.google };
  }

  return null;
}

export function createLLMClient(config: LLMConfig): LLMClient {
  switch (config.provider) {
    case 'anthropic':
      return createAnthropicClient(config.apiKey, config.model);
    case 'openai':
      return createOpenAIClient(config.apiKey, config.model);
    case 'google':
      return createGoogleClient(config.apiKey, config.model);
    default:
      throw new Error(`Unsupported LLM provider: ${config.provider}`);
  }
}
