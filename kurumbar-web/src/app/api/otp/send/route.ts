import { NextResponse } from "next/server";
import {
  MOBILE_REGEX,
  OtpPurpose,
  issueStatelessOtp,
  proxyToBackend,
} from "@/lib/otpServer";

interface SendOtpBody {
  mobile?: unknown;
  purpose?: unknown;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as SendOtpBody;
    const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
    const purpose: OtpPurpose =
      body.purpose === "LOGIN" ? "LOGIN" : "REGISTRATION";

    if (!MOBILE_REGEX.test(mobile)) {
      return NextResponse.json(
        {
          message:
            "Please enter a valid 10-digit Indian mobile number starting with 6-9.",
        },
        { status: 400 },
      );
    }

    // Prefer live NestJS backend when reachable (handles duplicate DB check & member sync)
    const proxied = await proxyToBackend("/otp/send", { mobile, purpose });
    if (proxied) {
      return NextResponse.json(proxied.body, { status: proxied.status });
    }

    // Fallback to server-side stateless HMAC OTP API (for standalone Vercel deployment)
    const issued = await issueStatelessOtp(mobile, purpose);
    return NextResponse.json(issued.body, { status: issued.status });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send OTP.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
