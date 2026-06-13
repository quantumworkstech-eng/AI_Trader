import http from "node:http";

const provider = (process.env.AI_PROVIDER || "openai").toLowerCase();
const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || "127.0.0.1";

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function buildPrompt(payload) {
  return `
You are a cautious intraday trading analyst for XAUUSD and major liquid markets.
Use the chart snapshot below. Do not invent missing data.
Return concise JSON only with:
trend, bias, action, confidence_0_to_100, entry_zone, stop_loss, tp1, tp2, tp3, invalidation, why, risks.

Rules:
- This is analysis, not guaranteed profit.
- Prefer "WAIT" if the setup is unclear.
- Respect the local levels but you may disagree and explain why.
- For scalping, avoid entries with poor reward/risk or after a move is already extended.

Chart snapshot:
${JSON.stringify(payload, null, 2)}
`.trim();
}

async function askOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is missing");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1",
      input: prompt
    })
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(`OpenAI error ${response.status}: ${JSON.stringify(json)}`);
  }

  return json.output_text || JSON.stringify(json);
}

async function askGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }]
        }
      ]
    })
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(`Gemini error ${response.status}: ${JSON.stringify(json)}`);
  }

  return json.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n") || JSON.stringify(json);
}

async function forwardToDiscord(text) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) return;

  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: `AI trading analysis\n\`\`\`json\n${text.slice(0, 1800)}\n\`\`\``
    })
  });
}

async function handlePredict(payload) {
  const prompt = buildPrompt(payload);
  const answer = provider === "gemini" ? await askGemini(prompt) : await askOpenAI(prompt);
  await forwardToDiscord(answer);
  return answer;
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");

  if (req.method === "GET" && req.url === "/health") {
    res.end(JSON.stringify({ ok: true, provider }));
    return;
  }

  if (req.method !== "POST" || req.url !== "/tradingview") {
    res.statusCode = 404;
    res.end(JSON.stringify({ ok: false, error: "Use POST /tradingview" }));
    return;
  }

  try {
    const payload = await readJson(req);
    const action = payload.action || "observe";

    if (action === "observe") {
      console.log(JSON.stringify({ observedAt: new Date().toISOString(), payload }, null, 2));
      res.end(JSON.stringify({ ok: true, action: "observe" }));
      return;
    }

    if (action === "predict") {
      const answer = await handlePredict(payload);
      console.log("\nAI analysis\n", answer, "\n");
      res.end(JSON.stringify({ ok: true, action: "predict", answer }));
      return;
    }

    res.end(JSON.stringify({ ok: true, action: "off" }));
  } catch (error) {
    console.error(error);
    res.statusCode = 500;
    res.end(JSON.stringify({ ok: false, error: error.message }));
  }
});

server.listen(port, host, () => {
  console.log(`AI trading webhook listening on http://${host}:${port}`);
  console.log(`TradingView webhook path: http://YOUR_PUBLIC_URL/tradingview`);
});
