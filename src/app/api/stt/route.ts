import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const configured = Boolean(process.env.GROQ_API_KEY?.trim());
  return NextResponse.json({ configured });
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "stt",
    limit: 30,
    windowSeconds: 300,
  });
  if (limited) return limited;

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ fallback: true, text: "" }, { status: 200 });
  }

  try {
    const form = await request.formData();
    const audio = form.get("audio");
    const prompt = String(
      form.get("prompt") ??
        "Cosmoshift Dubai AI automation consultation. Names like Roshan, Rohan, Azeez. Emails like gmail.com, outlook.com."
    );

    if (!audio || !(audio instanceof Blob)) {
      return NextResponse.json({ error: "Missing audio blob" }, { status: 400 });
    }

    const groqForm = new FormData();
    groqForm.append("file", audio, "speech.webm");
    groqForm.append("model", "whisper-large-v3-turbo");
    groqForm.append("language", "en");
    groqForm.append("temperature", "0");
    groqForm.append("prompt", prompt);

    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: groqForm,
    });

    if (!res.ok) {
      return NextResponse.json({ fallback: true, text: "" }, { status: 200 });
    }

    const data = await res.json();
    const text = String(data?.text ?? "").trim();
    return NextResponse.json({ fallback: false, text });
  } catch {
    return NextResponse.json({ fallback: true, text: "" }, { status: 200 });
  }
}
