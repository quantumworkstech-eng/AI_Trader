# AI Trader

TradingView AI observe/predict bridge for XAUUSD and other liquid symbols.

## What This Includes

- `AI_Observe_Predict_TradingView.pine` - Pine Script indicator for TradingView.
- `ai-trading-webhook/` - Node.js webhook server that receives TradingView alerts and calls OpenAI or Gemini.
- `render.yaml` - Render Blueprint for one-click web service deployment.

## Deploy On Render

1. Create a Render Blueprint from this repository.
2. Add environment variables:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_key
OPENAI_MODEL=gpt-4.1
```

Or:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-3.5-flash
```

3. After deploy, use this TradingView webhook URL:

```text
https://YOUR_RENDER_SERVICE.onrender.com/tradingview
```

## TradingView Setup

1. Paste `AI_Observe_Predict_TradingView.pine` into TradingView Pine Editor.
2. Add it to your chart.
3. Create an alert with `Any alert() function call`.
4. Paste your Render webhook URL.
5. Turn on `Observe` or `Predict` from the indicator settings.

TradingView Pine cannot receive the AI response back into the dashboard. The AI answer appears in Render logs or Discord if `DISCORD_WEBHOOK_URL` is configured.
