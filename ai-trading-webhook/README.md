# AI TradingView Webhook

TradingView Pine scripts cannot call OpenAI or Gemini directly and cannot receive API responses back into a Pine dashboard. This bridge receives TradingView alert JSON, calls OpenAI or Gemini from a safe server environment, then prints the answer and can optionally forward it to Discord.

## Setup

1. Copy `.env.example` to `.env` and add either `OPENAI_API_KEY` or `GEMINI_API_KEY`.
2. Start the server:

```bash
npm start
```

3. Expose `http://127.0.0.1:8787` with a tunnel such as ngrok or Cloudflare Tunnel.
4. In TradingView, create an alert on the `AI Observe/Predict Bridge` indicator.
5. Choose `Any alert() function call`.
6. Set the webhook URL to:

```text
https://YOUR_PUBLIC_URL/tradingview
```

## How To Use

- Turn on `Observe` in the indicator settings to stream chart snapshots to the server.
- Turn on `Predict` to ask the configured AI provider for trend, bias, entry zone, SL, TP1, TP2, TP3, invalidation, and reasoning.
- Pine will still show local rule-based levels on the chart. The AI answer appears in the server log or Discord if `DISCORD_WEBHOOK_URL` is set.

## Providers

Use OpenAI:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4.1
HOST=127.0.0.1
```

Use Gemini:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash
HOST=127.0.0.1
```
