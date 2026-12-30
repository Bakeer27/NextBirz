import { NextResponse, type NextRequest } from "next/server";
import { handlers } from "@/infrastructure/auth/auth";
import { checkRateLimit, getClientIp } from "@/infrastructure/auth/rate-limit";

export const GET = handlers.GET;

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`auth:${getClientIp(request)}`, { limit: 20, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many authentication requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }
  return handlers.POST(request);
}
