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
export interface ConfigGetter {
    get(key: string): string | undefined;
}
export declare function detectProvider(config: ConfigGetter): LLMConfig | null;
export declare function createLLMClient(config: LLMConfig): LLMClient;
