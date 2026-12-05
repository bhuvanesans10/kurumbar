import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
} from "@nestjs/common";
import { OtpService } from "./otp.service";
import { PrismaService } from "src/prisma/prisma.service";

interface PrismaMemberMock {
  member: {
    findUnique: jest.Mock;
  };
}

describe("OtpService", () => {
  let service: OtpService;
  let prismaMock: PrismaMemberMock;
  let moduleRef: TestingModule;

  const createServiceWithEnv = async (
    env: Record<string, string | undefined>,
  ) => {
    prismaMock = {
      member: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    const configMock = {
      get: jest.fn((key: string) => env[key]),
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        OtpService,
        { provide: ConfigService, useValue: configMock },
        { provide: PrismaService, useValue: prismaMock },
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

  it("throws InternalServerErrorException on startup if SMS_PROVIDER=FAST2SMS lacks FAST2SMS_API_KEY", async () => {
    await expect(
      createServiceWithEnv({
        COOKIE_SIGN_SECRET: "test-signing-secret-12345",
        SMS_PROVIDER: "FAST2SMS",
      }),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it("omits devOtp when OTP_ALLOW_DEV_PREVIEW is false", async () => {
    const strictService = await createServiceWithEnv({
      COOKIE_SIGN_SECRET: "test-signing-secret-12345",
      SMS_PROVIDER: "SANDBOX",
      OTP_ALLOW_DEV_PREVIEW: "false",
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
        SMS_PROVIDER: "SANDBOX",
        OTP_ALLOW_DEV_PREVIEW: "true",
      });
    });

    it("sends a 6-digit OTP and verifies it once, then rejects replay", async () => {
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
      });

      expect(verified.verified).toBe(true);
      expect(verified.mobile).toBe("9876543210");
      expect(verified.verificationToken).toContain(".");
      expect(verified.member).toBeNull();

      // Replay must fail (one-time use)
      await expect(
        service.verifyOtp({ mobile: "9876543210", otp: sent.devOtp! }),
      ).rejects.toThrow(BadRequestException);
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

    it("allows existing mobile on LOGIN and returns hydrated member on verify", async () => {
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
      });
      expect(verified.verified).toBe(true);
      expect(verified.member).toEqual(existingMember);
    });

    it("enforces resend cooldown (429 Too Many Requests)", async () => {
      await service.sendOtp({ mobile: "9876543211", purpose: "LOGIN" });

      await expect(
        service.sendOtp({ mobile: "9876543211", purpose: "LOGIN" }),
      ).rejects.toThrow(HttpException);

      try {
        await service.sendOtp({ mobile: "9876543211", purpose: "LOGIN" });
      } catch (err) {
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
          service.verifyOtp({ mobile: "9876543212", otp: wrongOtp }),
        ).rejects.toThrow(BadRequestException);
      }

      // 5th invalid attempt triggers 429 and deletes OTP
      await expect(
        service.verifyOtp({ mobile: "9876543212", otp: wrongOtp }),
      ).rejects.toThrow(HttpException);

      // Even the original OTP must now fail
      await expect(
        service.verifyOtp({ mobile: "9876543212", otp: sent.devOtp! }),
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
        service.verifyOtp({ mobile: "9876543213", otp: sent.devOtp! }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
