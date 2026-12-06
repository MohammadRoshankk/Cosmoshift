import { NextRequest, NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { enforceRateLimit } from "@/lib/rate-limit";

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "tts",
    limit: 30,
    windowSeconds: 300,
  });
  if (limited) return limited;

  let tts: MsEdgeTTS | null = null;
  try {
    const body = await request.json();
    const rawText = String(body.text ?? "").trim();
    const rate = typeof body.rate === "number" ? body.rate : 1.06;

    if (!rawText) {
      return NextResponse.json({ error: "Text is required." }, { status: 400 });
    }

    const clipped = rawText.slice(0, 600);
    // Convert numeric rate (e.g. 0.75 or 0.94) to SSML percentage string (-25% to +0%)
    const pct = Math.max(-40, Math.min(20, Math.round((rate - 1) * 100)));
    const rateStr = pct >= 0 ? `+${pct}%` : `${pct}%`;

    tts = new MsEdgeTTS({ connectionTimeoutMs: 8000, synthesisTimeoutMs: 12000 });
    await tts.setMetadata(
      "en-US-AriaNeural",
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const safeText = escapeXml(clipped);
    const { audioStream } = tts.toStream(safeText, { rate: rateStr });

    const audioBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      audioStream.on("data", (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("end", () => {
        resolve(Buffer.concat(chunks));
      });
      audioStream.on("error", (err: Error) => {
        reject(err);
      });
    });

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "TTS synthesis failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    if (tts) {
      try {
        tts.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}
