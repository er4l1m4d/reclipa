import { NextResponse } from "next/server";
import { userSafeError } from "@/lib/api-errors";
import { normalizeWords } from "@/lib/word-timings";
import { getGroqApiKey } from "@/lib/env";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  const apiKey = getGroqApiKey();

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Missing GROQ_API_KEY environment variable. Add a valid key to .env.local and restart the app.",
      },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const audioFile = formData.get("file");

    if (!(audioFile instanceof File)) {
      return NextResponse.json(
        { error: "Missing audio file stream in form data." },
        { status: 400 }
      );
    }

    const maxSizeMB = 4;
    const sizeMB = audioFile.size / (1024 * 1024);
    if (sizeMB > maxSizeMB) {
      return NextResponse.json(
        {
          error: `File is ${sizeMB.toFixed(1)}MB. Server limit is ${maxSizeMB}MB. Please compress the audio first.`,
        },
        { status: 413 }
      );
    }

    const groqPayload = new FormData();
    groqPayload.append("file", audioFile, audioFile.name || "audio.wav");
    groqPayload.append("model", "whisper-large-v3");
    groqPayload.append("response_format", "verbose_json");
    groqPayload.append("timestamp_granularities[]", "word");

    const groqResponse = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: groqPayload,
      }
    );

    if (!groqResponse.ok) {
      const errorText = await groqResponse.text();
      return NextResponse.json(
        {
          error: `Groq API error (${groqResponse.status}): ${errorText}`,
        },
        { status: groqResponse.status }
      );
    }

    const data = await groqResponse.json();

    const segments = Array.isArray(data.segments) ? data.segments : [];
    return NextResponse.json({ segments, words: normalizeWords(data) });
  } catch (error) {
    return NextResponse.json(
      { error: userSafeError(error, "Transcription failed.") },
      { status: 500 }
    );
  }
}
