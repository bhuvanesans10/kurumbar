import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";
import { AuthService } from "src/auth/auth.service";
import { PrismaService } from "src/prisma/prisma.service";
import { SendOtpDto } from "./dto/send-otp.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";

export type OtpPurpose = "REGISTRATION" | "LOGIN";

export interface SendOtpResponse {
  success: boolean;
  mobile: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  deliveryMode: "SMS" | "SANDBOX";
  message: string;
  devOtp?: string;
}

export interface VerifyOtpResponse {
  verified: boolean;
  mobile: string;
  verificationToken: string;
  accessToken?: string;
  member: Record<string, unknown> | null;
}

const ALLOWED_SMS_PROVIDERS = new Set([
  "SANDBOX",
  "FAST2SMS",
  "MSG91",
  "TWILIO",
]);

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly signingSecret: string;
  private readonly smsProvider: string;
  private readonly allowDevPreview: boolean;
  private readonly fast2SmsApiKey?: string;
  private readonly msg91AuthKey?: string;
  private readonly msg91TemplateId?: string;
  private readonly twilioAccountSid?: string;
  private readonly twilioAuthToken?: string;
  private readonly twilioFromNumber?: string;

  static readonly OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
  static readonly RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
  static readonly MAX_ATTEMPTS = 5;
  static readonly MAX_DAILY_SENDS_PER_MOBILE = 10;
  static readonly MAX_STORE_ENTRIES = 10_000;
  static readonly SMS_TIMEOUT_MS = 10_000;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {
    const secret = this.configService.get<string>("COOKIE_SIGN_SECRET")?.trim();
    if (!secret || secret === "your value here") {
      throw new InternalServerErrorException(
        "COOKIE_SIGN_SECRET is required to initialize OtpService",
      );
    }
    this.signingSecret = secret;

    const corsEnv = (this.configService.get<string>("CORS_ENV") ?? "DEV")
      .trim()
      .toUpperCase();

    const rawProvider = this.configService.get<string>("SMS_PROVIDER")?.trim();
    this.smsProvider =
      rawProvider && rawProvider !== "your value here"
        ? rawProvider.toUpperCase()
        : "SANDBOX";

    if (!ALLOWED_SMS_PROVIDERS.has(this.smsProvider)) {
      throw new InternalServerErrorException(
        `Unsupported SMS_PROVIDER "${this.smsProvider}". Allowed: SANDBOX, FAST2SMS, MSG91, TWILIO`,
      );
    }

    if (corsEnv === "PROD" && this.smsProvider === "SANDBOX") {
      throw new InternalServerErrorException(
        "SMS_PROVIDER=SANDBOX is forbidden when CORS_ENV=PROD. Configure FAST2SMS, MSG91, or TWILIO.",
      );
    }

    // Strictly opt-in and restricted to DEV only (fail-closed)
    const previewFlag = this.configService
      .get<string>("OTP_ALLOW_DEV_PREVIEW")
      ?.trim()
      .toLowerCase();
    this.allowDevPreview = corsEnv === "DEV" && previewFlag === "true";

    if (this.smsProvider === "FAST2SMS") {
      const apiKey = this.configService.get<string>("FAST2SMS_API_KEY")?.trim();
      if (!apiKey || apiKey === "your value here") {
        throw new InternalServerErrorException(
          "FAST2SMS_API_KEY is required when SMS_PROVIDER=FAST2SMS",
        );
      }
      this.fast2SmsApiKey = apiKey;
    } else if (this.smsProvider === "MSG91") {
      const authKey = this.configService.get<string>("MSG91_AUTH_KEY")?.trim();
      const templateId = this.configService
        .get<string>("MSG91_TEMPLATE_ID")
        ?.trim();
      if (
        !authKey ||
        !templateId ||
        authKey === "your value here" ||
        templateId === "your value here"
      ) {
        throw new InternalServerErrorException(
          "MSG91_AUTH_KEY and MSG91_TEMPLATE_ID are required when SMS_PROVIDER=MSG91",
        );
      }
      this.msg91AuthKey = authKey;
      this.msg91TemplateId = templateId;
    } else if (this.smsProvider === "TWILIO") {
      const accountSid = this.configService
        .get<string>("TWILIO_ACCOUNT_SID")
        ?.trim();
      const authToken = this.configService
        .get<string>("TWILIO_AUTH_TOKEN")
        ?.trim();
      const fromNumber = this.configService
        .get<string>("TWILIO_FROM_NUMBER")
        ?.trim();
      if (
        !accountSid ||
        !authToken ||
        !fromNumber ||
        accountSid === "your value here" ||
        authToken === "your value here"
      ) {
        throw new InternalServerErrorException(
          "TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER are required when SMS_PROVIDER=TWILIO",
        );
      }
      this.twilioAccountSid = accountSid;
      this.twilioAuthToken = authToken;
      this.twilioFromNumber = fromNumber;
    }
  }

  private storeKey(mobile: string, purpose: OtpPurpose): string {
    return `${purpose}:${mobile}`;
  }

  private hashOtp(mobile: string, purpose: OtpPurpose, otp: string): string {
    return crypto
      .createHmac("sha256", this.signingSecret)
      .update(`${purpose}:${mobile}:${otp}`)
      .digest("hex");
  }

  private createVerificationToken(mobile: string, purpose: OtpPurpose): string {
    const expiresAt = Date.now() + 15 * 60 * 1000;
    const jti = crypto.randomBytes(12).toString("hex");
    const payload = `${mobile}.${purpose}.${expiresAt}.${jti}`;
    const sig = crypto
      .createHmac("sha256", this.signingSecret)
      .update(`verified:${payload}`)
      .digest("hex");
    return `${Buffer.from(payload, "utf8").toString("base64url")}.${sig}`;
  }

  async verifyAndConsumeVerificationToken(
    token: string | undefined,
    expectedMobile: string,
    expectedPurpose: OtpPurpose,
  ): Promise<void> {
    const trimmed = token?.trim();
    if (!trimmed) {
      throw new UnauthorizedException(
        "Mobile OTP verification token is required.",
      );
    }

    const parts = trimmed.split(".");
    if (parts.length !== 2) {
      throw new UnauthorizedException("Invalid OTP verification token.");
    }

    const [encodedPayload, providedSig] = parts;
    let payload: string;
    try {
      payload = Buffer.from(encodedPayload, "base64url").toString("utf8");
    } catch {
      throw new UnauthorizedException("Malformed OTP verification token.");
    }

    const expectedSig = crypto
      .createHmac("sha256", this.signingSecret)
      .update(`verified:${payload}`)
      .digest("hex");
    const providedBuf = Buffer.from(providedSig, "hex");
    const expectedBuf = Buffer.from(expectedSig, "hex");
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      throw new UnauthorizedException("Invalid OTP verification signature.");
    }

    const segments = payload.split(".");
    if (segments.length !== 4) {
      throw new UnauthorizedException("Invalid OTP verification payload.");
    }

    const [mobile, purpose, expRaw, jti] = segments;
    const exp = Number(expRaw);
    if (
      mobile !== expectedMobile.trim() ||
      purpose !== expectedPurpose ||
      !Number.isFinite(exp) ||
      exp <= Date.now() ||
      !jti
    ) {
      throw new UnauthorizedException(
        "OTP verification token is expired or does not match this mobile number.",
      );
    }

    try {
      await this.prisma.otpConsumedToken.create({
        data: {
          jti,
          expiresAt: new Date(exp),
        },
      });
    } catch {
      throw new UnauthorizedException(
        "OTP verification token has already been used.",
      );
    }
  }

  private async pruneExpired(now: number): Promise<void> {
    const nowDate = new Date(now);
    await Promise.all([
      this.prisma.otpChallenge.deleteMany({
        where: { expiresAt: { lte: nowDate } },
      }),
      this.prisma.otpDailyQuota.deleteMany({
        where: { resetAt: { lte: nowDate } },
      }),
      this.prisma.otpConsumedToken.deleteMany({
        where: { expiresAt: { lte: nowDate } },
      }),
    ]);
  }

  private maskMobile(mobile: string): string {
    return `${mobile.slice(0, 2)}XXXXXX${mobile.slice(-2)}`;
  }

  private async dispatchSms(
    mobile: string,
    otp: string,
  ): Promise<"SMS" | "SANDBOX"> {
    try {
      if (this.smsProvider === "FAST2SMS" && this.fast2SmsApiKey) {
        const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
          method: "POST",
          headers: {
            authorization: this.fast2SmsApiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            route: "otp",
            variables_values: otp,
            numbers: mobile,
          }),
          signal: AbortSignal.timeout(OtpService.SMS_TIMEOUT_MS),
        });
        if (!res.ok) {
          this.logger.error(
            `Fast2SMS delivery failed with status ${res.status}`,
          );
          throw new InternalServerErrorException(
            "Failed to dispatch OTP SMS. Please try again.",
          );
        }
        return "SMS";
      }

      if (
        this.smsProvider === "MSG91" &&
        this.msg91AuthKey &&
        this.msg91TemplateId
      ) {
        const res = await fetch("https://control.msg91.com/api/v5/otp", {
          method: "POST",
          headers: {
            authkey: this.msg91AuthKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            template_id: this.msg91TemplateId,
            mobile: `91${mobile}`,
            otp,
          }),
          signal: AbortSignal.timeout(OtpService.SMS_TIMEOUT_MS),
        });
        if (!res.ok) {
          this.logger.error(`MSG91 delivery failed with status ${res.status}`);
          throw new InternalServerErrorException(
            "Failed to dispatch OTP SMS. Please try again.",
          );
        }
        return "SMS";
      }

      if (
        this.smsProvider === "TWILIO" &&
        this.twilioAccountSid &&
        this.twilioAuthToken &&
        this.twilioFromNumber
      ) {
        const params = new URLSearchParams({
          To: `+91${mobile}`,
          From: this.twilioFromNumber,
          Body: `Kurumbar Community verification code: ${otp}. Valid for 5 minutes.`,
        });
        const basicAuth = Buffer.from(
          `${this.twilioAccountSid}:${this.twilioAuthToken}`,
        ).toString("base64");
        const res = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(this.twilioAccountSid)}/Messages.json`,
          {
            method: "POST",
            headers: {
              Authorization: `Basic ${basicAuth}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: params.toString(),
            signal: AbortSignal.timeout(OtpService.SMS_TIMEOUT_MS),
          },
        );
        if (!res.ok) {
          this.logger.error(`Twilio delivery failed with status ${res.status}`);
          throw new InternalServerErrorException(
            "Failed to dispatch OTP SMS. Please try again.",
          );
        }
        return "SMS";
      }
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }
      this.logger.error(
        `SMS provider (${this.smsProvider}) network failure: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new InternalServerErrorException(
        "Failed to dispatch OTP SMS. Please try again.",
      );
    }

    this.logger.log(
      `[OTP SANDBOX] Generated OTP for ${this.maskMobile(mobile)}`,
    );
    return "SANDBOX";
  }

  async sendOtp(dto: SendOtpDto): Promise<SendOtpResponse> {
    const mobile = dto.mobile.trim();
    const purpose: OtpPurpose = dto.purpose ?? "REGISTRATION";
    const now = Date.now();

    await this.pruneExpired(now);

    const key = this.storeKey(mobile, purpose);
    const existingOtp = await this.prisma.otpChallenge.findUnique({
      where: { storeKey: key },
    });
    if (existingOtp && existingOtp.resendAllowedAt.getTime() > now) {
      const waitSeconds = Math.ceil(
        (existingOtp.resendAllowedAt.getTime() - now) / 1000,
      );
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Please wait ${waitSeconds} seconds before requesting a new OTP.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const daily = await this.prisma.otpDailyQuota.findUnique({
      where: { mobile },
    });
    if (
      daily &&
      daily.resetAt.getTime() > now &&
      daily.count >= OtpService.MAX_DAILY_SENDS_PER_MOBILE
    ) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message:
            "Daily OTP limit reached for this mobile number. Please try again tomorrow.",
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (purpose === "REGISTRATION") {
      const existingMember = await this.prisma.member.findUnique({
        where: { mobile },
        select: { id: true },
      });
      if (existingMember) {
        throw new ConflictException(
          "A member with this mobile number is already registered.",
        );
      }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const deliveryMode = await this.dispatchSms(mobile, otp);

    const otpHash = this.hashOtp(mobile, purpose, otp);
    const expiresAt = new Date(now + OtpService.OTP_TTL_MS);
    const resendAllowedAt = new Date(now + OtpService.RESEND_COOLDOWN_MS);

    await this.prisma.otpChallenge.upsert({
      where: { storeKey: key },
      create: {
        storeKey: key,
        mobile,
        purpose,
        otpHash,
        expiresAt,
        resendAllowedAt,
        attempts: 0,
      },
      update: {
        otpHash,
        expiresAt,
        resendAllowedAt,
        attempts: 0,
      },
    });

    const nextResetAt = new Date(now + 24 * 60 * 60 * 1000);
    if (!daily || daily.resetAt.getTime() <= now) {
      await this.prisma.otpDailyQuota.upsert({
        where: { mobile },
        create: {
          mobile,
          count: 1,
          resetAt: nextResetAt,
        },
        update: {
          count: 1,
          resetAt: nextResetAt,
        },
      });
    } else {
      await this.prisma.otpDailyQuota.update({
        where: { mobile },
        data: { count: { increment: 1 } },
      });
    }

    const response: SendOtpResponse = {
      success: true,
      mobile,
      expiresInSeconds: OtpService.OTP_TTL_MS / 1000,
      resendAfterSeconds: OtpService.RESEND_COOLDOWN_MS / 1000,
      deliveryMode,
      message:
        deliveryMode === "SMS"
          ? "OTP sent to your mobile number via SMS."
          : "OTP generated in API sandbox mode (configure SMS_PROVIDER in .env for live SMS).",
    };

    if (deliveryMode === "SANDBOX" && this.allowDevPreview) {
      response.devOtp = otp;
    }

    return response;
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<VerifyOtpResponse> {
    const mobile = dto.mobile.trim();
    const otp = dto.otp.trim();
    const now = Date.now();

    let resolvedKey: string | null = null;
    let record: {
      storeKey: string;
      otpHash: string;
      expiresAt: Date;
      attempts: number;
      purpose: string;
    } | null = null;

    if (dto.purpose) {
      resolvedKey = this.storeKey(mobile, dto.purpose);
      record = await this.prisma.otpChallenge.findUnique({
        where: { storeKey: resolvedKey },
      });
    } else {
      const regKey = this.storeKey(mobile, "REGISTRATION");
      const loginKey = this.storeKey(mobile, "LOGIN");
      const candidates = await this.prisma.otpChallenge.findMany({
        where: { storeKey: { in: [regKey, loginKey] } },
      });
      const regRecord = candidates.find((c) => c.storeKey === regKey);
      const loginRecord = candidates.find((c) => c.storeKey === loginKey);
      if (regRecord) {
        resolvedKey = regKey;
        record = regRecord;
      } else if (loginRecord) {
        resolvedKey = loginKey;
        record = loginRecord;
      }
    }

    if (!record || !resolvedKey) {
      throw new BadRequestException(
        "No active OTP found for this mobile number. Please request a new OTP.",
      );
    }

    if (record.expiresAt.getTime() <= now) {
      await this.prisma.otpChallenge.deleteMany({
        where: { storeKey: resolvedKey },
      });
      throw new BadRequestException(
        "OTP has expired. Please request a new OTP.",
      );
    }

    if (record.attempts >= OtpService.MAX_ATTEMPTS) {
      await this.prisma.otpChallenge.deleteMany({
        where: { storeKey: resolvedKey },
      });
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: "Too many invalid OTP attempts. Please request a new OTP.",
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const verifiedPurpose: OtpPurpose =
      record.purpose === "LOGIN" ? "LOGIN" : "REGISTRATION";

    const expectedBuf = Buffer.from(record.otpHash, "hex");
    const actualBuf = Buffer.from(
      this.hashOtp(mobile, verifiedPurpose, otp),
      "hex",
    );
    const isMatch =
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf);

    if (!isMatch) {
      const nextAttempts = record.attempts + 1;
      const remaining = OtpService.MAX_ATTEMPTS - nextAttempts;
      if (remaining <= 0) {
        await this.prisma.otpChallenge.deleteMany({
          where: { storeKey: resolvedKey },
        });
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: "Too many invalid OTP attempts. Please request a new OTP.",
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      await this.prisma.otpChallenge.update({
        where: { storeKey: resolvedKey },
        data: { attempts: nextAttempts },
      });
      throw new BadRequestException(
        `Invalid OTP code. ${remaining} attempt(s) remaining.`,
      );
    }

    const deleted = await this.prisma.otpChallenge.deleteMany({
      where: { storeKey: resolvedKey },
    });
    if (deleted.count === 0) {
      throw new BadRequestException(
        "No active OTP found for this mobile number. Please request a new OTP.",
      );
    }

    const existingMember = await this.prisma.member.findUnique({
      where: { mobile },
      select: {
        id: true,
        membershipId: true,
        nameTa: true,
        nameEn: true,
        mobile: true,
        gender: true,
        dob: true,
        bloodGroup: true,
        fatherName: true,
        district: true,
        constituency: true,
        address: true,
        pincode: true,
        kulam: true,
        kuladeivam: true,
        education: true,
        jobTitle: true,
        photoUrl: true,
        status: true,
        createdAt: true,
      },
    });

    const accessToken = existingMember
      ? this.authService.signAccessToken({
          sub: existingMember.id,
          role: "MEMBER",
          mobile: existingMember.mobile,
          name: existingMember.nameEn,
        })
      : undefined;

    this.logger.log(`Verified mobile OTP for ${this.maskMobile(mobile)}`);

    return {
      verified: true,
      mobile,
      verificationToken: this.createVerificationToken(mobile, verifiedPurpose),
      ...(accessToken ? { accessToken } : {}),
      member: existingMember
        ? (existingMember as unknown as Record<string, unknown>)
        : null,
    };
  }
}
