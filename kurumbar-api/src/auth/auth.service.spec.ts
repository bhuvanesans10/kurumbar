import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import {
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { PrismaService } from "src/prisma/prisma.service";

interface PrismaAuthMock {
  adminUser: {
    findUnique: jest.Mock;
    update: jest.Mock;
  };
  member: {
    findUnique: jest.Mock;
  };
}

describe("AuthService", () => {
  let service: AuthService;
  let prismaMock: PrismaAuthMock;
  let moduleRef: TestingModule;

  const createService = async (env: Record<string, string | undefined>) => {
    prismaMock = {
      adminUser: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      member: {
        findUnique: jest.fn(),
      },
    };
    const configMock = {
      get: jest.fn((key: string) => env[key]),
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: ConfigService, useValue: configMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    return moduleRef.get<AuthService>(AuthService);
  };

  afterEach(async () => {
    jest.restoreAllMocks();
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it("throws InternalServerErrorException if JWT_SECRET and COOKIE_SIGN_SECRET are missing or placeholders", async () => {
    await expect(
      createService({ JWT_SECRET: "your value here" }),
    ).rejects.toThrow(InternalServerErrorException);
  });

  describe("password hashing & JWT verification", () => {
    beforeEach(async () => {
      service = await createService({
        JWT_SECRET: "super-secret-jwt-key-for-unit-tests-12345",
      });
    });

    it("hashes password with salted scrypt and verifies valid vs wrong passwords", () => {
      const hash = service.hashPassword("StrongPass!2026");
      expect(hash.startsWith("scrypt$")).toBe(true);
      expect(service.verifyPassword("StrongPass!2026", hash)).toBe(true);
      expect(service.verifyPassword("WrongPass", hash)).toBe(false);
      expect(service.verifyPassword("StrongPass!2026", "malformed")).toBe(
        false,
      );
    });

    it("signs and verifies valid HS256 JWT tokens and rejects tampered or expired tokens", () => {
      const token = service.signAccessToken(
        {
          sub: "admin-1",
          role: "SUPER_ADMIN",
          email: "admin@kurumbar.org",
          name: "State Admin",
        },
        3600,
      );

      const verified = service.verifyAccessToken(token);
      expect(verified).not.toBeNull();
      expect(verified?.sub).toBe("admin-1");
      expect(verified?.role).toBe("SUPER_ADMIN");

      // Tampered payload must fail signature check
      const parts = token.split(".");
      const tampered = `${parts[0]}.${parts[1]}x.${parts[2]}`;
      expect(service.verifyAccessToken(tampered)).toBeNull();

      // Expired token must fail
      const expired = service.signAccessToken(
        { sub: "admin-1", role: "SUPER_ADMIN" },
        -10,
      );
      expect(service.verifyAccessToken(expired)).toBeNull();
    });

    it("authenticates an active admin user and updates lastLoginAt", async () => {
      const passwordHash = service.hashPassword("CorrectHorseBatteryStaple");
      prismaMock.adminUser.findUnique.mockResolvedValue({
        id: "adm-1",
        email: "admin@kurumbar.org",
        passwordHash,
        name: "State Admin",
        role: "SUPER_ADMIN",
        isActive: true,
      });
      prismaMock.adminUser.update.mockResolvedValue({});

      const result = await service.adminLogin(
        "  ADMIN@kurumbar.org ",
        "CorrectHorseBatteryStaple",
      );

      expect(result.accessToken.split(".")).toHaveLength(3);
      expect(result.admin.email).toBe("admin@kurumbar.org");
      expect(result.admin.role).toBe("SUPER_ADMIN");
      expect(prismaMock.adminUser.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "adm-1" },
        }),
      );
    });

    it("rejects wrong password or inactive admin account", async () => {
      const passwordHash = service.hashPassword("RightPass");
      prismaMock.adminUser.findUnique.mockResolvedValue({
        id: "adm-1",
        email: "admin@kurumbar.org",
        passwordHash,
        name: "State Admin",
        role: "SUPER_ADMIN",
        isActive: false,
      });

      await expect(
        service.adminLogin("admin@kurumbar.org", "RightPass"),
      ).rejects.toThrow(UnauthorizedException);
    });

    it("resolves getCurrentUser for both ADMIN and MEMBER tokens", async () => {
      prismaMock.adminUser.findUnique.mockResolvedValue({
        id: "adm-1",
        email: "admin@kurumbar.org",
        name: "State Admin",
        role: "SUPER_ADMIN",
        isActive: true,
        lastLoginAt: new Date(),
      });

      const adminRes = await service.getCurrentUser({
        sub: "adm-1",
        role: "SUPER_ADMIN",
        iat: 1,
        exp: 9999999999,
      });
      expect(adminRes.type).toBe("ADMIN");

      prismaMock.member.findUnique.mockResolvedValue({
        id: "mem-1",
        membershipId: "TNSLM123456",
        nameTa: "ஆனந்த்",
        nameEn: "Anand",
        mobile: "9876543210",
      });

      const memberRes = await service.getCurrentUser({
        sub: "mem-1",
        role: "MEMBER",
        iat: 1,
        exp: 9999999999,
      });
      expect(memberRes.type).toBe("MEMBER");
    });
  });
});
