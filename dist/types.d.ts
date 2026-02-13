import type { SessionHistoryEntry } from '@trikhub/manifest';
export interface TrikConfigContext {
    get(key: string): string | undefined;
    has(key: string): boolean;
    keys(): string[];
}
export interface Article {
    id: string;
    title: string;
    summary: string;
    content: string;
    topics: string[];
}
export interface SkillInput {
    input: {
        topic?: string;
        articleId?: string;
        reference?: string;
        articleIds?: string[];
    };
    action: string;
    session?: {
        sessionId: string;
        history: SessionHistoryEntry[];
    };
    config?: TrikConfigContext;
}
export type TopicCategory = 'AI' | 'technology' | 'science' | 'health' | 'business' | 'other';
export interface SearchOutput {
    responseMode: 'template';
    agentData: {
        template: 'success' | 'empty' | 'error';
        count?: number;
        topic?: TopicCategory;
        articleIds?: string[];
    };
}
export interface DetailsOutputPassthrough {
    responseMode: 'passthrough';
    agentData?: undefined;
    userContent: {
        contentType: 'article';
        content: string;
        metadata?: {
            title: string;
            articleId: string;
        };
    };
}
export interface DetailsOutputTemplate {
    responseMode: 'template';
    agentData: {
        template: 'not_found' | 'error';
    };
    userContent?: undefined;
}
export type DetailsOutput = DetailsOutputPassthrough | DetailsOutputTemplate;
export interface ListOutputPassthrough {
    responseMode: 'passthrough';
    agentData?: undefined;
    userContent: {
        contentType: 'article-list';
        content: string;
        metadata?: {
            count: number;
        };
    };
}
export interface ListOutputTemplate {
    responseMode: 'template';
    agentData: {
        template: 'no_articles' | 'error';
    };
    userContent?: undefined;
}
export type ListOutput = ListOutputPassthrough | ListOutputTemplate;
export type SkillOutput = SearchOutput | DetailsOutput | ListOutput;
