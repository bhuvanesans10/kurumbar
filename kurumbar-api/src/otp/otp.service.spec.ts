import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import { OtpService } from "./otp.service";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthService } from "src/auth/auth.service";

interface PrismaMemberMock {
  member: {
    findUnique: jest.Mock;
  };
}

interface AuthServiceMock {
  signAccessToken: jest.Mock;
}

describe("OtpService", () => {
  let service: OtpService;
  let prismaMock: PrismaMemberMock;
  let authMock: AuthServiceMock;
  let moduleRef: TestingModule;

  const createServiceWithEnv = async (
    env: Record<string, string | undefined>,
  ) => {
    prismaMock = {
      member: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    authMock = {
      signAccessToken: jest.fn().mockReturnValue("signed.member.jwt"),
    };
    const configMock = {
      get: jest.fn((key: string) => env[key]),
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        OtpService,
        { provide: ConfigService, useValue: configMock },
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuthService, useValue: authMock },
      ],
    }).compile();

    return moduleRef.get<OtpService>(OtpService);
  };

  afterEach(async () => {
    jest.restoreAllMocks();
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it("throws InternalServerErrorException on startup if COOKIE_SIGN_SECRET is missing", async () => {
    await expect(createServiceWithEnv({})).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it("throws InternalServerErrorException on startup if SMS_PROVIDER=SANDBOX in PROD", async () => {
    await expect(
      createServiceWithEnv({
        COOKIE_SIGN_SECRET: "test-signing-secret-12345",
        CORS_ENV: "PROD",
        SMS_PROVIDER: "SANDBOX",
      }),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it("throws InternalServerErrorException on startup if SMS_PROVIDER=FAST2SMS lacks FAST2SMS_API_KEY", async () => {
    await expect(
      createServiceWithEnv({
        COOKIE_SIGN_SECRET: "test-signing-secret-12345",
        SMS_PROVIDER: "FAST2SMS",
      }),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it("omits devOtp by default (fail-closed) when OTP_ALLOW_DEV_PREVIEW is unset", async () => {
    const strictService = await createServiceWithEnv({
      COOKIE_SIGN_SECRET: "test-signing-secret-12345",
      CORS_ENV: "DEV",
      SMS_PROVIDER: "SANDBOX",
    });

    const sent = await strictService.sendOtp({
      mobile: "9876543219",
      purpose: "LOGIN",
    });

    expect(sent.success).toBe(true);
    expect(sent.devOtp).toBeUndefined();
  });

  describe("sendOtp & verifyOtp flow", () => {
    beforeEach(async () => {
      service = await createServiceWithEnv({
        COOKIE_SIGN_SECRET: "test-signing-secret-12345",
        CORS_ENV: "DEV",
        SMS_PROVIDER: "SANDBOX",
        OTP_ALLOW_DEV_PREVIEW: "true",
      });
    });

    it("sends a 6-digit OTP, verifies once, validates single-use verificationToken, and rejects replay", async () => {
      const sent = await service.sendOtp({
        mobile: "9876543210",
        purpose: "REGISTRATION",
      });

      expect(sent.success).toBe(true);
      expect(sent.mobile).toBe("9876543210");
      expect(sent.deliveryMode).toBe("SANDBOX");
      expect(sent.devOtp).toMatch(/^\d{6}$/);

      const verified = await service.verifyOtp({
        mobile: "9876543210",
        otp: sent.devOtp!,
        purpose: "REGISTRATION",
      });

      expect(verified.verified).toBe(true);
      expect(verified.mobile).toBe("9876543210");
      expect(verified.verificationToken).toContain(".");
      expect(verified.accessToken).toBeUndefined();
      expect(verified.member).toBeNull();

      // Token works once for matching mobile & purpose
      expect(() =>
        service.verifyAndConsumeVerificationToken(
          verified.verificationToken,
          "9876543210",
          "REGISTRATION",
        ),
      ).not.toThrow();

      // Replay of the same verificationToken must fail
      expect(() =>
        service.verifyAndConsumeVerificationToken(
          verified.verificationToken,
          "9876543210",
          "REGISTRATION",
        ),
      ).toThrow(UnauthorizedException);

      // OTP replay must fail
      await expect(
        service.verifyOtp({
          mobile: "9876543210",
          otp: sent.devOtp!,
          purpose: "REGISTRATION",
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it("rejects verificationToken when purpose or mobile does not match", async () => {
      const sent = await service.sendOtp({
        mobile: "9876543218",
        purpose: "LOGIN",
      });
      const verified = await service.verifyOtp({
        mobile: "9876543218",
        otp: sent.devOtp!,
        purpose: "LOGIN",
      });

      expect(() =>
        service.verifyAndConsumeVerificationToken(
          verified.verificationToken,
          "9876543218",
          "REGISTRATION",
        ),
      ).toThrow(UnauthorizedException);

      expect(() =>
        service.verifyAndConsumeVerificationToken(
          verified.verificationToken,
          "9999999999",
          "LOGIN",
        ),
      ).toThrow(UnauthorizedException);

      expect(() =>
        service.verifyAndConsumeVerificationToken(
          undefined,
          "9876543218",
          "LOGIN",
        ),
      ).toThrow(UnauthorizedException);
    });

    it("rejects duplicate mobile on REGISTRATION before sending OTP", async () => {
      prismaMock.member.findUnique.mockResolvedValue({
        id: "m1",
        mobile: "9876543210",
      });

      await expect(
        service.sendOtp({ mobile: "9876543210", purpose: "REGISTRATION" }),
      ).rejects.toThrow(ConflictException);
    });

    it("allows existing mobile on LOGIN, issues member accessToken, and returns hydrated member", async () => {
      const existingMember = {
        id: "m1",
        membershipId: "TNERM123456",
        nameTa: "கே. செந்தில்குமார்",
        nameEn: "K. Senthilkumar",
        mobile: "9876543210",
      };
      prismaMock.member.findUnique.mockResolvedValue(existingMember);

      const sent = await service.sendOtp({
        mobile: "9876543210",
        purpose: "LOGIN",
      });
      expect(sent.success).toBe(true);

      const verified = await service.verifyOtp({
        mobile: "9876543210",
        otp: sent.devOtp!,
        purpose: "LOGIN",
      });
      expect(verified.verified).toBe(true);
      expect(verified.accessToken).toBe("signed.member.jwt");
      expect(authMock.signAccessToken).toHaveBeenCalledWith({
        sub: "m1",
        role: "MEMBER",
        mobile: "9876543210",
        name: "K. Senthilkumar",
      });
      expect(verified.member).toEqual(existingMember);
    });

    it("enforces resend cooldown (429 Too Many Requests)", async () => {
      await service.sendOtp({ mobile: "9876543211", purpose: "LOGIN" });

      try {
        await service.sendOtp({ mobile: "9876543211", purpose: "LOGIN" });
        fail("Expected 429 HttpException");
      } catch (err) {
        expect(err).toBeInstanceOf(HttpException);
        expect((err as HttpException).getStatus()).toBe(
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    });

    it("locks OTP after 5 failed verification attempts", async () => {
      const sent = await service.sendOtp({
        mobile: "9876543212",
        purpose: "LOGIN",
      });
      const wrongOtp = sent.devOtp === "111111" ? "222222" : "111111";

      for (let i = 0; i < 4; i++) {
        await expect(
          service.verifyOtp({
            mobile: "9876543212",
            otp: wrongOtp,
            purpose: "LOGIN",
          }),
        ).rejects.toThrow(BadRequestException);
      }

      // 5th invalid attempt triggers 429 and deletes OTP
      await expect(
        service.verifyOtp({
          mobile: "9876543212",
          otp: wrongOtp,
          purpose: "LOGIN",
        }),
      ).rejects.toThrow(HttpException);

      // Even the original OTP must now fail
      await expect(
        service.verifyOtp({
          mobile: "9876543212",
          otp: sent.devOtp!,
          purpose: "LOGIN",
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it("rejects expired OTPs", async () => {
      const baseTime = 1_700_000_000_000;
      jest.spyOn(Date, "now").mockReturnValue(baseTime);

      const sent = await service.sendOtp({
        mobile: "9876543213",
        purpose: "LOGIN",
      });

      // Advance clock past 5-minute TTL
      jest
        .spyOn(Date, "now")
        .mockReturnValue(baseTime + OtpService.OTP_TTL_MS + 1000);

      await expect(
        service.verifyOtp({
          mobile: "9876543213",
          otp: sent.devOtp!,
          purpose: "LOGIN",
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
