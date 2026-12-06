"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Mail, MessageCircle, MessageSquare, Send, X } from "lucide-react";
import {
  captureAttribution,
  generateEventId,
  trackMetaPixelEvent,
} from "@/lib/attribution";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  cta?: { label: string; href: string };
}

const QUICK_PROMPTS = [
  "What CRMs do you integrate?",
  "WhatsApp EN / AR automation",
  "Pricing & launch timeline",
  "Request a callback",
];

function getBotReply(input: string): {
  text: string;
  cta?: { label: string; href: string };
  openLeadCapture?: boolean;
} {
  const q = input.toLowerCase();

  if (q.includes("callback") || q.includes("contact") || q.includes("call me")) {
    return {
      text: "Happy to have our Dubai team message or call you. Drop your details below and we'll reach out shortly.",
      openLeadCapture: true,
    };
  }

  if (q.includes("book") || q.includes("slot") || q.includes("schedule")) {
    return {
      text: "You can pick a 30-minute Dubai GST slot directly on our live calendar.",
      cta: { label: "Open Strategy Call Calendar →", href: "/book" },
    };
  }

  if (q.includes("crm") || q.includes("hubspot") || q.includes("zoho") || q.includes("salesforce")) {
    return {
      text: "Cosmoshift integrates HubSpot, Zoho CRM, Pipedrive, GoHighLevel, Salesforce, and Supabase—syncing leads, deals, and GCLID/UTM attribution two-way.",
      cta: { label: "Book a CRM Audit →", href: "/book" },
    };
  }

  if (q.includes("whatsapp") || q.includes("arabic") || q.includes("en / ar")) {
    return {
      text: "We build official WhatsApp Business API workflows in English & Arabic for instant lead qualification, booking reminders, and CRM logging.",
      cta: { label: "See Available Call Slots →", href: "/book" },
    };
  }

  if (q.includes("price") || q.includes("cost") || q.includes("timeline") || q.includes("long")) {
    return {
      text: "Core lead-to-CRM and WhatsApp pipelines typically launch in 1–3 weeks. We scope fixed builds or ongoing partnerships after a free 30-min discovery call.",
      cta: { label: "Schedule Discovery Call →", href: "/book" },
    };
  }

  return {
    text: "Our Dubai engineering team builds autonomous n8n/Make/Zapier workflows, CRM syncs, and WhatsApp Business agents. Want to pick a time or request a callback?",
    cta: { label: "Book a Free Strategy Call →", href: "/book" },
  };
}

export function FloatingDock() {
  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState("");
  const [showLeadBox, setShowLeadBox] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("+971 ");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSent, setLeadSent] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hi! I'm the Cosmoshift Assistant. Ask about AI agents, CRM sync, WhatsApp automation, or request a callback.",
    },
  ]);

  function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };

    const reply = getBotReply(trimmed);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: "bot",
      text: reply.text,
      cta: reply.cta,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (reply.openLeadCapture) {
      setShowLeadBox(true);
    }
    setInput("");
  }

  async function handleChatLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLeadError(null);
    setLeadSubmitting(true);

    try {
      const eventId = generateEventId();
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: leadName,
          phone: leadPhone,
          email: leadEmail,
          message: "Submitted via Cosmoshift AI Chat Widget",
          consent: true,
          event_id: eventId,
          ...captureAttribution(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLeadError(data.error || "Please check your details.");
      } else {
        trackMetaPixelEvent("Lead", { content_name: "chat_widget_callback" }, eventId);
        setLeadSent(true);
      }
    } catch {
      setLeadError("Network error. Please try again.");
    } finally {
      setLeadSubmitting(false);
    }
  }

  return (
    <>
      {chatOpen ? (
        <div className="fixed bottom-[136px] left-3 right-3 z-50 flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0B101E] text-white shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:left-auto sm:right-6 sm:w-full sm:max-w-sm md:bottom-24">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#050811] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#DCF263]" />
              <div>
                <p className="font-display text-sm font-semibold text-white">Cosmoshift AI</p>
                <p className="text-[11px] text-[#94A3B8]">Dubai Automation Assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Close chat"
              className="cs-transition rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto p-4 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"
                  }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 leading-relaxed ${msg.sender === "user"
                      ? "bg-[#DCF263] font-medium text-[#050811]"
                      : "border border-white/10 bg-[#050811] text-slate-200"
                    }`}
                >
                  {msg.text}
                </div>
                {msg.cta ? (
                  <Link
                    href={msg.cta.href}
                    className="mt-1.5 inline-flex items-center rounded-full border border-[#DCF263]/40 bg-[#DCF263]/10 px-3 py-1 text-[11px] font-semibold text-[#DCF263] hover:bg-[#DCF263]/20"
                  >
                    {msg.cta.label}
                  </Link>
                ) : null}
              </div>
            ))}

            {/* Inline Chat Callback Capture */}
            {showLeadBox ? (
              <div className="rounded-xl border border-[#DCF263]/30 bg-[#050811] p-3">
                {leadSent ? (
                  <div className="flex items-center gap-2 text-[#DCF263]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="font-medium">
                      Saved! Cosmoshift will reach out on WhatsApp/email shortly.
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleChatLeadSubmit} className="space-y-2">
                    <p className="font-semibold text-[#DCF263]">Quick Callback Request</p>
                    <input
                      id="chat-lead-name"
                      name="chat_lead_name"
                      type="text"
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="Full Name *"
                      className="w-full rounded-lg border border-white/10 bg-[#0B101E] px-2.5 py-2 text-base text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none sm:py-1.5 sm:text-xs"
                    />
                    <input
                      id="chat-lead-phone"
                      name="chat_lead_phone"
                      type="tel"
                      required
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="WhatsApp / Phone *"
                      className="w-full rounded-lg border border-white/10 bg-[#0B101E] px-2.5 py-2 text-base text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none sm:py-1.5 sm:text-xs"
                    />
                    <input
                      id="chat-lead-email"
                      name="chat_lead_email"
                      type="email"
                      required
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="Work Email *"
                      className="w-full rounded-lg border border-white/10 bg-[#0B101E] px-2.5 py-2 text-base text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none sm:py-1.5 sm:text-xs"
                    />
                    {leadError ? <p className="text-[11px] text-rose-300">{leadError}</p> : null}
                    <button
                      type="submit"
                      disabled={leadSubmitting}
                      className="cs-transition flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#DCF263] py-2 font-semibold text-[#050811] hover:bg-[#CFE650] disabled:opacity-60"
                    >
                      {leadSubmitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        "Send to Cosmoshift"
                      )}
                    </button>
                  </form>
                )}
              </div>
            ) : null}

            {/* Quick prompt chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="cs-transition rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#94A3B8] hover:border-[#DCF263]/40 hover:text-white"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-white/10 bg-[#050811] p-3"
          >
            <input
              id="chat-widget-input"
              name="chat_widget_input"
              aria-label="Chat message"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about AI agents, CRM, WhatsApp..."
              className="flex-1 bg-transparent px-2 text-base text-white placeholder:text-slate-500 focus:outline-none sm:text-xs"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="cs-transition flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCF263] text-[#050811] hover:bg-[#CFE650]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : null}

      {/* Floating Bottom-Right Dock (Email + WhatsApp + Chatbot) */}
      <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2.5 md:bottom-6 md:right-6">
        {!chatOpen ? (
          <>
            <a
              href="mailto:cosmoshift8@gmail.com"
              onClick={() => trackMetaPixelEvent("Contact", { content_name: "email_dock" })}
              aria-label="Email Cosmoshift"
              className="group cs-transition flex items-center gap-2 rounded-full border border-white/15 bg-[#0B101E]/95 p-3 text-white shadow-lg backdrop-blur-md hover:border-[#DCF263]/50"
            >
              <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium text-white transition-all duration-200 group-hover:max-w-xs group-hover:pl-1 sm:inline-block">
                Email us
              </span>
              <Mail className="h-4 w-4 text-[#DCF263]" />
            </a>

            <a
              href="https://wa.me/971567474001"
              onClick={() => trackMetaPixelEvent("Contact", { content_name: "whatsapp_dock" })}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="group cs-transition flex items-center gap-2 rounded-full border border-white/15 bg-[#0B101E]/95 p-3 text-white shadow-lg backdrop-blur-md hover:border-[#25D366]/60"
            >
              <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium text-white transition-all duration-200 group-hover:max-w-xs group-hover:pl-1 sm:inline-block">
                Chat on WhatsApp
              </span>
              <MessageCircle className="h-4 w-4 text-[#25D366]" />
            </a>
          </>
        ) : null}

        <button
          type="button"
          onClick={() => setChatOpen((prev) => !prev)}
          aria-label={chatOpen ? "Close AI chat" : "Open AI chat"}
          className="cs-transition flex items-center gap-2 rounded-full bg-[#DCF263] px-4 py-3 text-xs font-semibold text-[#050811] shadow-xl hover:bg-[#CFE650]"
        >
          {chatOpen ? <X className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
          <span className="hidden sm:inline">{chatOpen ? "Close" : "Ask Cosmoshift AI"}</span>
        </button>
      </div>
    </>
  );
}
