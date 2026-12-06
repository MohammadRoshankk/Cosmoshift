import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();
const MAX_MEMORY_BUCKETS = 2000;

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function hashKey(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  if (memoryBuckets.size > MAX_MEMORY_BUCKETS) {
    for (const [k, entry] of memoryBuckets.entries()) {
      if (entry.resetAt <= now) memoryBuckets.delete(k);
    }
  }

  const existing = memoryBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(limit - 1, 0),
      resetIn: windowSeconds,
    };
  }

  existing.count += 1;
  const resetIn = Math.max(Math.ceil((existing.resetAt - now) / 1000), 1);
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(limit - existing.count, 0),
    resetIn,
  };
}

function buildRateLimitResponse(
  limit: number,
  remaining: number,
  resetIn: number
): NextResponse {
  return NextResponse.json(
    {
      error: "Too many requests. Please wait a moment and try again.",
      retryAfterSeconds: resetIn,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(resetIn),
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": String(remaining),
        "X-RateLimit-Reset": String(resetIn),
      },
    }
  );
}

export interface RateLimitOptions {
  bucket: string;
  limit: number;
  windowSeconds: number;
}

/**
 * Distributed sliding/fixed-window rate limiter backed by Supabase Postgres RPC
 * with an automatic in-memory burst guard & local fallback.
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export async function enforceRateLimit(
  request: NextRequest,
  options: RateLimitOptions
): Promise<NextResponse | null> {
  const { bucket, limit, windowSeconds } = options;
  const ip = getClientIp(request);
  const key = `${bucket}:${hashKey(ip)}`;

  // 1. Fast per-instance guard absorbs abusive bursts before hitting DB
  const memResult = checkMemoryRateLimit(key, limit, windowSeconds);
  if (!memResult.allowed) {
    return buildRateLimitResponse(limit, memResult.remaining, memResult.resetIn);
  }

  // 2. Distributed check across all serverless instances via Supabase RPC
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });

    if (error || !data) {
      return null;
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (row && row.allowed === false) {
      const resetIn =
        typeof row.reset_in === "number" && row.reset_in > 0
          ? row.reset_in
          : windowSeconds;
      return buildRateLimitResponse(limit, 0, resetIn);
    }
  } catch {
    // Non-blocking fallback to per-instance memory guard
  }

  return null;
}
