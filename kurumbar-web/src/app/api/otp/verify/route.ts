import { NextResponse } from "next/server";
import {
  MOBILE_REGEX,
  OTP_REGEX,
  isLocalChallengeToken,
  proxyToBackend,
  verifyStatelessOtp,
} from "@/lib/otpServer";

interface VerifyOtpBody {
  mobile?: unknown;
  otp?: unknown;
  challengeToken?: unknown;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as VerifyOtpBody;
    const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
    const otp = typeof body.otp === "string" ? body.otp.trim() : "";
    const challengeToken =
      typeof body.challengeToken === "string"
        ? body.challengeToken.trim()
        : undefined;

    if (!MOBILE_REGEX.test(mobile)) {
      return NextResponse.json(
        { message: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 },
      );
    }

    if (!OTP_REGEX.test(otp)) {
      return NextResponse.json(
        { message: "Please enter a valid 6-digit OTP code." },
        { status: 400 },
      );
    }

    // If the OTP was issued by the Next.js server fallback, verify against its signed challengeToken
    if (isLocalChallengeToken(challengeToken)) {
      const verified = verifyStatelessOtp(mobile, otp, challengeToken);
      return NextResponse.json(verified.body, { status: verified.status });
    }

    // Otherwise verify against the live NestJS OTP service
    const proxied = await proxyToBackend("/otp/verify", { mobile, otp });
    if (proxied) {
      return NextResponse.json(proxied.body, { status: proxied.status });
    }

    // Fallback check if challengeToken exists
    const verified = verifyStatelessOtp(mobile, otp, challengeToken);
    return NextResponse.json(verified.body, { status: verified.status });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to verify OTP.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
