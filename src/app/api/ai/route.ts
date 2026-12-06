import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";

const OFF_TOPIC_PATTERN =
  /\b(python|javascript|java|c\+\+|html|css|sql|code|program|script|algorithm|weather|joke|poem|song|movie|recipe|capital of|who is the president|math|calculate|solve|translate)\b/i;

export function getFallbackBusinessPitch(businessRaw: string): string {
  const b = businessRaw.toLowerCase();
  if (b.includes("real estate") || b.includes("property") || b.includes("broker")) {
    return "Oh nice! For real estate, we can automate portal and WhatsApp enquiries in English or Arabic, sync viewings straight into your CRM, plus AI voice receptionists, automated follow-ups, and custom property portals. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("clinic") || b.includes("dental") || b.includes("health") || b.includes("medical")) {
    return "Awesome! For a clinic, we can automate 24/7 AI call and WhatsApp bookings, patient reminders, and 5-star Google reviews—plus billing sync, reporting, and custom patient portals. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("salon") || b.includes("spa") || b.includes("beauty") || b.includes("aesthetic")) {
    return "Love that! For a salon or studio, we can turn Instagram and WhatsApp DMs into booked chairs 24/7, automate Google review requests, plus staff scheduling and loyalty apps. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("ecom") || b.includes("shop") || b.includes("store") || b.includes("retail")) {
    return "Nice! For e-commerce, we can automate WhatsApp order support, abandoned cart recovery, and inventory or CRM sync—plus custom storefronts, invoicing, and repeat-buyer campaigns. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("agency") || b.includes("consult") || b.includes("marketing") || b.includes("software")) {
    return "Got it! For an agency, we can automate lead qualification, CRM updates, and client onboarding—plus automated reporting, document processing, and custom client dashboards. To get you more info and connect you with our team, what's your name?";
  }
  return `Oh nice! For ${businessRaw.trim()}, we can automate your inbound leads, WhatsApp and CRM workflows, and follow-ups—plus AI voice receptionists, invoicing, document handling, and custom web or mobile tools. To get you more info and connect you with our team, what's your name?`;
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "ai-chat",
    limit: 30,
    windowSeconds: 300,
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const businessInput = String(body.text ?? "").trim();

    if (!businessInput) {
      return NextResponse.json({ error: "Text is required." }, { status: 400 });
    }

    if (OFF_TOPIC_PATTERN.test(businessInput)) {
      return NextResponse.json({
        offTopic: true,
        reply:
          "I'm not able to answer that particular question—I'm here specifically to help automate your business. What kind of business are you running?",
        source: "guardrail",
      });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL || "openrouter/free";

    if (!apiKey || apiKey.trim() === "") {
      return NextResponse.json({
        offTopic: false,
        reply: getFallbackBusinessPitch(businessInput),
        source: "local",
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);

    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://cosmoshift.ai",
          "X-Title": "Cosmoshift Voice Agent",
        },
        body: JSON.stringify({
          model,
          temperature: 0.6,
          max_tokens: 450,
          messages: [
            {
              role: "system",
              content: [
                "You are Cosmoshift's friendly Dubai AI voice consultant on a quick 2.5-minute call.",
                "Tone: warm, casual, human (like a WhatsApp voice call).",
                "Rules:",
                "1. ONLY answer about business automation, AI agents, CRM, WhatsApp/IG DM setters, voice receptionists, invoicing, reporting, or custom web/mobile apps.",
                "2. If the user asks anything off-topic (coding, Python, weather, trivia, math), politely decline and ask what kind of business they run.",
                "3. Otherwise, give 2-3 tailored automation ideas for their exact business, explicitly mention we also handle more (voice receptionists, invoicing, reporting, or custom web/mobile tools), and end by asking their name so we can connect them with our team.",
                "4. Keep the entire reply under 55 words, plain spoken English (no bullet points or markdown).",
              ].join(" "),
            },
            {
              role: "user",
              content: businessInput,
            },
          ],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!res.ok) {
        return NextResponse.json({
          offTopic: false,
          reply: getFallbackBusinessPitch(businessInput),
          source: "local-fallback",
        });
      }

      const data = await res.json();
      const reply = String(data?.choices?.[0]?.message?.content ?? "").trim();

      if (!reply) {
        return NextResponse.json({
          offTopic: false,
          reply: getFallbackBusinessPitch(businessInput),
          source: "local-fallback",
        });
      }

      return NextResponse.json({
        offTopic: false,
        reply,
        source: "openrouter",
      });
    } catch {
      clearTimeout(timeout);
      return NextResponse.json({
        offTopic: false,
        reply: getFallbackBusinessPitch(businessInput),
        source: "local-fallback",
      });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
