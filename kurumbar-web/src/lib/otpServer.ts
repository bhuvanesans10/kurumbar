import crypto from "node:crypto";

export const MOBILE_REGEX = /^[6-9]\d{9}$/;
export const OTP_REGEX = /^\d{6}$/;

export type OtpPurpose = "REGISTRATION" | "LOGIN";

export interface SendOtpResult {
  success: boolean;
  mobile: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  deliveryMode: "SMS" | "SANDBOX";
  message: string;
  challengeToken?: string;
  devOtp?: string;
}

export interface VerifyOtpResult {
  verified: boolean;
  mobile: string;
  verificationToken: string;
  member: Record<string, unknown> | null;
}

interface ChallengePayload {
  jti: string;
  mobile: string;
  purpose: OtpPurpose;
  exp: number;
  otpHash: string;
}

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_ATTEMPTS = 5;
const MAX_TRACKED_ENTRIES = 10_000;
const PROXY_TIMEOUT_MS = 3_000;
const SMS_TIMEOUT_MS = 10_000;
const CHALLENGE_PREFIX = "ks1.";

const lastSentByMobile = new Map<string, number>();
const usedChallenges = new Set<string>();
const attemptsByChallenge = new Map<string, number>();

function pruneMaps(now: number): void {
  for (const [mobile, allowedAt] of lastSentByMobile.entries()) {
    if (allowedAt <= now) {
      lastSentByMobile.delete(mobile);
    }
  }
  if (usedChallenges.size >= MAX_TRACKED_ENTRIES) {
    usedChallenges.clear();
  }
  if (attemptsByChallenge.size >= MAX_TRACKED_ENTRIES) {
    attemptsByChallenge.clear();
  }
}

export function getBackendApiBaseUrl(): string | null {
  const configured =
    process.env.KURUMBAR_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

  if (configured && configured !== "your value here") {
    return configured.replace(/\/+$/, "");
  }

  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:3005/api";
  }

  return "https://kurumbar-api.vercel.app/api";
}

function getSmsProvider(): string {
  const raw = process.env.SMS_PROVIDER?.trim();
  if (!raw || raw === "your value here") return "SANDBOX";
  return raw.toUpperCase();
}

function getSigningSecret(): string {
  const explicit =
    process.env.OTP_SIGNING_SECRET?.trim() ||
    process.env.COOKIE_SIGN_SECRET?.trim();
  if (explicit && explicit !== "your value here") {
    return explicit;
  }

  const provider = getSmsProvider();
  if (process.env.NODE_ENV === "production" || provider !== "SANDBOX") {
    throw new Error(
      "OTP_SIGNING_SECRET or COOKIE_SIGN_SECRET must be set in production or when SMS_PROVIDER is enabled.",
    );
  }

  return "kurumbar-local-dev-sandbox-secret";
}

function hmacHex(secret: string, input: string): string {
  return crypto.createHmac("sha256", secret).update(input).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

async function dispatchSms(
  mobile: string,
  otp: string,
): Promise<"SMS" | "SANDBOX"> {
  const provider = getSmsProvider();

  if (provider === "FAST2SMS") {
    const apiKey = process.env.FAST2SMS_API_KEY?.trim();
    if (!apiKey || apiKey === "your value here") {
      throw new Error("FAST2SMS_API_KEY is missing.");
    }
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: "otp",
        variables_values: otp,
        numbers: mobile,
      }),
      signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`Fast2SMS delivery failed with HTTP ${res.status}`);
    }
    return "SMS";
  }

  if (provider === "MSG91") {
    const authKey = process.env.MSG91_AUTH_KEY?.trim();
    const templateId = process.env.MSG91_TEMPLATE_ID?.trim();
    if (
      !authKey ||
      !templateId ||
      authKey === "your value here" ||
      templateId === "your value here"
    ) {
      throw new Error("MSG91_AUTH_KEY and MSG91_TEMPLATE_ID are required.");
    }
    const res = await fetch("https://control.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        authkey: authKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile: `91${mobile}`,
        otp,
      }),
      signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`MSG91 delivery failed with HTTP ${res.status}`);
    }
    return "SMS";
  }

  if (provider === "TWILIO") {
    const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
    if (
      !accountSid ||
      !authToken ||
      !fromNumber ||
      accountSid === "your value here"
    ) {
      throw new Error("Twilio SMS credentials are required.");
    }
    const params = new URLSearchParams({
      To: `+91${mobile}`,
      From: fromNumber,
      Body: `Kurumbar Community verification code: ${otp}. Valid for 5 minutes.`,
    });
    const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString(
      "base64",
    );
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
        signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
      },
    );
    if (!res.ok) {
      throw new Error(`Twilio delivery failed with HTTP ${res.status}`);
    }
    return "SMS";
  }

  return "SANDBOX";
}

export async function proxyToBackend(
  endpointPath: string,
  payload: Record<string, unknown>,
): Promise<{ status: number; body: Record<string, unknown> } | null> {
  const baseUrl = getBackendApiBaseUrl();
  if (!baseUrl) return null;

  try {
    const res = await fetch(`${baseUrl}${endpointPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    });

    const body = (await res.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    return { status: res.status, body };
  } catch {
    return null;
  }
}

export async function issueStatelessOtp(
  mobile: string,
  purpose: OtpPurpose,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const now = Date.now();
  pruneMaps(now);

  const allowedAt = lastSentByMobile.get(mobile);
  if (allowedAt && allowedAt > now) {
    const waitSeconds = Math.ceil((allowedAt - now) / 1000);
    return {
      status: 429,
      body: {
        message: `Please wait ${waitSeconds} seconds before requesting a new OTP.`,
      },
    };
  }

  const secret = getSigningSecret();
  const otp = crypto.randomInt(100000, 1000000).toString();
  const deliveryMode = await dispatchSms(mobile, otp);

  const payload: ChallengePayload = {
    jti: crypto.randomBytes(12).toString("hex"),
    mobile,
    purpose,
    exp: now + OTP_TTL_MS,
    otpHash: hmacHex(secret, `otp:${mobile}:${otp}`),
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = hmacHex(secret, `challenge:${encoded}`);
  const challengeToken = `${CHALLENGE_PREFIX}${encoded}.${sig}`;

  lastSentByMobile.set(mobile, now + RESEND_COOLDOWN_MS);

  const allowPreview =
    process.env.NODE_ENV !== "production" &&
    process.env.OTP_ALLOW_DEV_PREVIEW?.trim().toLowerCase() === "true";

  const result: SendOtpResult = {
    success: true,
    mobile,
    expiresInSeconds: OTP_TTL_MS / 1000,
    resendAfterSeconds: RESEND_COOLDOWN_MS / 1000,
    deliveryMode,
    challengeToken,
    message:
      deliveryMode === "SMS"
        ? "OTP sent to your mobile number via SMS."
        : "OTP generated via server API sandbox (configure SMS_PROVIDER for live SMS).",
  };

  if (deliveryMode === "SANDBOX" && allowPreview) {
    result.devOtp = otp;
  }

  return { status: 200, body: result as unknown as Record<string, unknown> };
}

export function isLocalChallengeToken(token?: string): boolean {
  return typeof token === "string" && token.startsWith(CHALLENGE_PREFIX);
}

export function verifyStatelessOtp(
  mobile: string,
  otp: string,
  challengeToken?: string,
): { status: number; body: Record<string, unknown> } {
  if (!challengeToken || !challengeToken.startsWith(CHALLENGE_PREFIX)) {
    return {
      status: 400,
      body: {
        message:
          "No active OTP session found. Please request a new OTP and try again.",
      },
    };
  }

  const secret = getSigningSecret();
  const withoutPrefix = challengeToken.slice(CHALLENGE_PREFIX.length);
  const parts = withoutPrefix.split(".");
  if (parts.length !== 2) {
    return {
      status: 400,
      body: { message: "Invalid OTP verification session. Please resend OTP." },
    };
  }

  const [encoded, providedSig] = parts;
  const expectedSig = hmacHex(secret, `challenge:${encoded}`);
  if (!safeEqualHex(expectedSig, providedSig)) {
    return {
      status: 400,
      body: { message: "Invalid OTP verification session. Please resend OTP." },
    };
  }

  let payload: ChallengePayload;
  try {
    payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as ChallengePayload;
  } catch {
    return {
      status: 400,
      body: { message: "Malformed OTP verification session." },
    };
  }

  if (usedChallenges.has(payload.jti)) {
    return {
      status: 400,
      body: { message: "This OTP has already been used. Request a new OTP." },
    };
  }

  if (payload.mobile !== mobile) {
    return {
      status: 400,
      body: { message: "Mobile number does not match the OTP request." },
    };
  }

  if (payload.exp <= Date.now()) {
    return {
      status: 400,
      body: { message: "OTP has expired. Please request a new OTP." },
    };
  }

  const currentAttempts = attemptsByChallenge.get(payload.jti) ?? 0;
  if (currentAttempts >= MAX_ATTEMPTS) {
    return {
      status: 429,
      body: {
        message: "Too many invalid OTP attempts. Please request a new OTP.",
      },
    };
  }

  const actualHash = hmacHex(secret, `otp:${mobile}:${otp}`);
  if (!safeEqualHex(payload.otpHash, actualHash)) {
    const nextAttempts = currentAttempts + 1;
    attemptsByChallenge.set(payload.jti, nextAttempts);
    const remaining = MAX_ATTEMPTS - nextAttempts;
    if (remaining <= 0) {
      return {
        status: 429,
        body: {
          message: "Too many invalid OTP attempts. Please request a new OTP.",
        },
      };
    }
    return {
      status: 400,
      body: {
        message: `Invalid OTP code. ${remaining} attempt(s) remaining.`,
      },
    };
  }

  usedChallenges.add(payload.jti);
  attemptsByChallenge.delete(payload.jti);

  const verifyExp = Date.now() + 15 * 60 * 1000;
  const verifyPayload = `${mobile}.${verifyExp}`;
  const verifySig = hmacHex(secret, `verified:${verifyPayload}`);
  const verificationToken = `${Buffer.from(verifyPayload).toString("base64url")}.${verifySig}`;

  const result: VerifyOtpResult = {
    verified: true,
    mobile,
    verificationToken,
    member: null,
  };

  return { status: 200, body: result as unknown as Record<string, unknown> };
}
