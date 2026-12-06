import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  GEMINI_LIVE_CONNECT_CONFIG,
  GEMINI_LIVE_MODEL,
} from "@/lib/gemini-live-config";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  return NextResponse.json({
    configured,
    model: GEMINI_LIVE_MODEL,
  });
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "gemini-live",
    limit: 5,
    windowSeconds: 600,
  });
  if (limited) return limited;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured" },
      { status: 503 }
    );
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1alpha" },
    });

    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(Date.now() + 10 * 60_000).toISOString(),
        liveConnectConstraints: {
          model: GEMINI_LIVE_MODEL,
          config: GEMINI_LIVE_CONNECT_CONFIG,
        },
      },
    });

    if (!token?.name) {
      return NextResponse.json(
        { error: "Failed to mint Gemini Live ephemeral token" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      token: token.name,
      model: GEMINI_LIVE_MODEL,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create ephemeral token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
