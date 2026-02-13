# Article Search Trik

A demo trik that searches for and retrieves articles from a mock database. Demonstrates type-directed privilege separation with session support.

## What it does

This trik provides three actions for interacting with a collection of articles:

- **search** - Search articles by topic using LLM-powered semantic matching. Returns matching article IDs and categorizes the query.
- **details** - Get full article content by ID or natural language reference (e.g., "the healthcare one").
- **list** - List article titles and summaries. Can use explicit IDs or pull from the last search results via session history.

The trik uses an LLM to:

1. Match search queries to relevant articles semantically
2. Resolve natural language references to specific article IDs using conversation history

## Installation

```bash
# Navigate to the root of your Agent project folder
trik install @molefas/trik-article-search
```

## Configuration

The trik supports multiple LLM providers. Set one of these API keys in your secrets:

| Key | Provider | Model | Priority |
|-----|----------|-------|----------|
| `ANTHROPIC_API_KEY` | Anthropic | claude-sonnet-4-20250514 | 1 (highest) |
| `OPENAI_API_KEY` | OpenAI | gpt-4o-mini | 2 |
| `GOOGLE_API_KEY` | Google | gemini-1.5-flash | 3 |

The first available key (by priority) determines which provider is used.

## Standalone Testing

```bash
# 1. Add your LLM API key to .trikhub/secrets.json
# 2. Build and test
npm run build
npm run test
```

## Project Structure

```
article-search/
├── graph.ts            # Main skill logic (invoke function + action handlers)
├── llm.ts              # Multi-provider LLM abstraction (Anthropic/OpenAI/Google)
├── types.ts            # TypeScript interfaces for inputs/outputs
├── data.ts             # Mock article database
├── manifest.json       # Trik manifest (actions, schemas, config)
├── test-trik.ts        # Standalone test script
├── .trikhub/
│   └── secrets.json    # API keys for testing
├── package.json
└── tsconfig.json
```

## Response Modes

- **template** - Used by `search` action. Returns structured data that gets rendered via response templates.
- **passthrough** - Used by `details` and `list` actions. Delivers content directly to the user (not visible to the host agent).
