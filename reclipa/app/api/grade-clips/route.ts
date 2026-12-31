import { NextResponse } from "next/server";
import { getGroqApiKey } from "@/lib/env";

const models = [
  "llama-3.3-70b-versatile",
  "mixtral-8x7b-32768",
  "llama-3.1-8b-instant",
];

export async function POST(request: Request) {
  const apiKey = getGroqApiKey();

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing GROQ_API_KEY. Add it to .env.local and restart." },
      { status: 500 }
    );
  }

  const { chunkText, agencyRules, strategicAngle } = await request.json();

  if (!chunkText) {
    return NextResponse.json({ error: "Missing chunkText." }, { status: 400 });
  }

  const safeRules = (agencyRules || "No specific rules provided.").replace(/\n/g, " ").slice(0, 2000);
  const safeAngle = (strategicAngle || "Viral Pacing — prioritize hooks, energy, and scroll-stopping moments.").replace(/\n/g, " ").slice(0, 500);

  const systemPrompt = `You are an expert video clip scorer for social media content.

CLIP LENGTH INSTRUCTION:
Prioritize self-contained conversational hooks. The ideal length is between 30 to 90 seconds. Only exceed 90 seconds if the contextual storytelling value is undeniably high.

SCORING:
Score each clip on three axes (0-10):
- hook_score: How attention-grabbing is the opening?
- retain_score: Does it hold attention throughout?
- rule_score: How well does it match the agency rules?

composite_score = (hook_score * 0.4) + (retain_score * 0.35) + (rule_score * 0.25)

Return ONLY a JSON object with this exact structure:
{
  "clips": [
    {
      "start": <number, seconds>,
      "end": <number, seconds>,
      "start_word": <number, word index in chunk>,
      "end_word": <number, word index in chunk>,
      "title": <string, short catchy title>,
      "hook_score": <number>,
      "retain_score": <number>,
      "rule_score": <number>,
      "composite_score": <number>,
      "reason": <string, brief explanation>
    }
  ]
}

Find up to 5 clips from the transcript chunk. If no clip meets quality threshold, return an empty clips array.`;

  const userPrompt = `AGENCY RULES:
${safeRules}

STRATEGIC ANGLE:
${safeAngle}

--- BEGIN TRANSCRIPT ---
${chunkText}
--- END TRANSCRIPT ---`;

  for (const model of models) {
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (response.status === 429) {
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }

      if (!response.ok) {
        const text = await response.text();
        return NextResponse.json(
          { error: `Groq error (${response.status}) on ${model}`, details: text },
          { status: response.status }
        );
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) continue;

      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch {
        continue;
      }

      return NextResponse.json({
        model: data.model,
        clips: parsed.clips || [],
      });
    } catch {
      continue;
    }
  }

  return NextResponse.json(
    { error: "All models failed or rate-limited. Try again shortly." },
    { status: 503 }
  );
}
