import { ARTICLES, getArticleById } from './data.js';
import { detectProvider, createLLMClient } from './llm.js';
async function handleSearch(topic, llm) {
    if (!topic || typeof topic !== 'string') {
        return { responseMode: 'template', agentData: { template: 'error' } };
    }
    const articleSummaries = ARTICLES.map((a) => `- ${a.id}: "${a.title}" (topics: ${a.topics.join(', ')})`).join('\n');
    try {
        const text = await llm.complete([
            {
                role: 'user',
                content: `Given this search query: "${topic}"
            Available articles:
            ${articleSummaries}

            Which articles are relevant to this query? Also categorize the query into one of these topics: AI, technology, science, health, business, other.

            Reply in JSON format only, no other text:
            {"matchingIds": ["art-001", "art-002"], "topic": "AI"}`,
            },
        ]);
        const result = JSON.parse(text);
        const matchingIds = result.matchingIds || [];
        const normalizedTopic = result.topic || 'other';
        if (matchingIds.length === 0) {
            return {
                responseMode: 'template',
                agentData: { template: 'empty', count: 0, topic: normalizedTopic, articleIds: [] },
            };
        }
        return {
            responseMode: 'template',
            agentData: {
                template: 'success',
                count: matchingIds.length,
                topic: normalizedTopic,
                articleIds: matchingIds,
            },
        };
    }
    catch (error) {
        console.error('[Skill] LLM search failed:', error);
        return { responseMode: 'template', agentData: { template: 'error' } };
    }
}
async function resolveReference(reference, history, llm) {
    const historyContext = history.length > 0
        ? history
            .map((entry, i) => {
            let content = `[${i + 1}] Action: ${entry.action}`;
            if (entry.userContent) {
                const uc = entry.userContent;
                if (uc.content)
                    content += `\nContent: ${uc.content}`;
            }
            if (entry.agentData) {
                const ad = entry.agentData;
                if (ad.articleIds)
                    content += `\nArticle IDs: ${ad.articleIds.join(', ')}`;
            }
            return content;
        })
            .join('\n\n')
        : 'No previous conversation.';
    const articleSummaries = ARTICLES.map((a) => `- ${a.id}: "${a.title}" (topics: ${a.topics.join(', ')})`).join('\n');
    try {
        const text = await llm.complete([
            {
                role: 'user',
                content: `Based on the conversation history and available articles, what article ID does "${reference}" refer to?
            Available articles:
            ${articleSummaries}

            Conversation history:
            ${historyContext}

            Reply with ONLY the article ID (e.g., "art-001") or "null" if you cannot determine it.`,
            },
        ], 50);
        return text === 'null' || text === '' ? null : text;
    }
    catch (error) {
        console.error('[Skill] LLM reference resolution failed:', error);
        return null;
    }
}
async function handleDetails(articleId, reference, history, llm) {
    let targetId = articleId;
    if (!targetId && reference) {
        targetId = (await resolveReference(reference, history, llm)) ?? undefined;
    }
    if (!targetId) {
        return { responseMode: 'template', agentData: { template: 'not_found' } };
    }
    const article = getArticleById(targetId);
    if (!article) {
        return { responseMode: 'template', agentData: { template: 'not_found' } };
    }
    return {
        responseMode: 'passthrough',
        userContent: {
            contentType: 'article',
            content: `# ${article.title}\n\n${article.summary}\n\n${article.content}`,
            metadata: { title: article.title, articleId: article.id },
        },
    };
}
function handleList(articleIds, history) {
    let targetIds = articleIds;
    if (!targetIds || targetIds.length === 0) {
        for (let i = history.length - 1; i >= 0; i--) {
            const entry = history[i];
            if (entry.action === 'search' && entry.agentData) {
                const agentData = entry.agentData;
                if (agentData.articleIds && agentData.articleIds.length > 0) {
                    targetIds = agentData.articleIds;
                    break;
                }
            }
        }
    }
    if (!targetIds || targetIds.length === 0) {
        return { responseMode: 'template', agentData: { template: 'no_articles' } };
    }
    const articles = targetIds
        .map((id) => getArticleById(id))
        .filter((a) => a !== undefined);
    if (articles.length === 0) {
        return { responseMode: 'template', agentData: { template: 'no_articles' } };
    }
    const formattedList = articles
        .map((article, index) => `${index + 1}. **${article.title}**\n   ${article.summary}`)
        .join('\n\n');
    return {
        responseMode: 'passthrough',
        userContent: {
            contentType: 'article-list',
            content: formattedList,
            metadata: { count: articles.length },
        },
    };
}
async function invoke(input) {
    const { action, session, config } = input;
    const history = session?.history ?? [];
    if (!config) {
        console.error('[Skill] No config provided');
        return { responseMode: 'template', agentData: { template: 'error' } };
    }
    const llmConfig = detectProvider(config);
    console.log('[Skill] invoke called:', { action, provider: llmConfig?.provider ?? 'none' });
    if (!llmConfig) {
        console.error('[Skill] No API key found (checked ANTHROPIC_API_KEY, OPENAI_API_KEY, GOOGLE_API_KEY)');
        return { responseMode: 'template', agentData: { template: 'error' } };
    }
    const llm = createLLMClient(llmConfig);
    switch (action) {
        case 'search':
            return handleSearch(input.input.topic ?? '', llm);
        case 'details':
            return handleDetails(input.input.articleId, input.input.reference, history, llm);
        case 'list':
            return handleList(input.input.articleIds, history);
        default:
            return { responseMode: 'template', agentData: { template: 'error' } };
    }
}
export default { invoke };
