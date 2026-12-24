import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";
import { PrismaService } from "src/prisma/prisma.service";
import { AdminRole } from "src/prisma/generated/enums";
import { AuthRole, AuthUserPayload, isAdminRole } from "./auth.types";
import {
  AdminChangePasswordDto,
  AdminSetupPasswordDto,
  CreateAdminUserDto,
} from "./dto/admin-password.dto";

export interface AdminLoginResult {
  accessToken: string;
  expiresInSeconds: number;
  admin: {
    id: string;
    email: string;
    name: string;
    role: AuthRole;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly jwtSecret: string;
  static readonly DEFAULT_TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const explicitJwt = this.configService.get<string>("JWT_SECRET")?.trim();
    const cookieFallback = this.configService
      .get<string>("COOKIE_SIGN_SECRET")
      ?.trim();
    const resolved =
      explicitJwt && explicitJwt !== "your value here"
        ? explicitJwt
        : cookieFallback && cookieFallback !== "your value here"
          ? cookieFallback
          : "";

    if (!resolved) {
      throw new InternalServerErrorException(
        "JWT_SECRET (or COOKIE_SIGN_SECRET) is required to initialize AuthService",
      );
    }
    this.jwtSecret = resolved;
  }

  hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt$${salt}$${derived}`;
  }

  verifyPassword(password: string, storedHash: string): boolean {
    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      return false;
    }
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) {
      return false;
    }
    const actualBuf = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, "hex");
    return (
      actualBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(actualBuf, expectedBuf)
    );
  }

  signAccessToken(
    claims: Omit<AuthUserPayload, "iat" | "exp">,
    ttlSeconds: number = AuthService.DEFAULT_TOKEN_TTL_SECONDS,
  ): string {
    const nowSec = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: "HS256", typ: "JWT" }),
      "utf8",
    ).toString("base64url");
    const payloadObj: AuthUserPayload = {
      ...claims,
      iat: nowSec,
      exp: nowSec + ttlSeconds,
    };
    const payload = Buffer.from(JSON.stringify(payloadObj), "utf8").toString(
      "base64url",
    );
    const signature = crypto
      .createHmac("sha256", this.jwtSecret)
      .update(`${header}.${payload}`)
      .digest("base64url");
    return `${header}.${payload}.${signature}`;
  }

  verifyAccessToken(token: string): AuthUserPayload | null {
    const trimmed = token.trim();
    const parts = trimmed.split(".");
    if (parts.length !== 3) {
      return null;
    }
    const [headerB64, payloadB64, sigB64] = parts;
    if (!headerB64 || !payloadB64 || !sigB64) {
      return null;
    }

    const expectedSig = crypto
      .createHmac("sha256", this.jwtSecret)
      .update(`${headerB64}.${payloadB64}`)
      .digest();
    let providedSig: Buffer;
    try {
      providedSig = Buffer.from(sigB64, "base64url");
    } catch {
      return null;
    }
    if (
      providedSig.length !== expectedSig.length ||
      !crypto.timingSafeEqual(providedSig, expectedSig)
    ) {
      return null;
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(payloadB64, "base64url").toString("utf8"),
      ) as Partial<AuthUserPayload>;
      if (
        typeof parsed.sub !== "string" ||
        typeof parsed.role !== "string" ||
        typeof parsed.exp !== "number"
      ) {
        return null;
      }
      if (parsed.exp <= Math.floor(Date.now() / 1000)) {
        return null;
      }
      return parsed as AuthUserPayload;
    } catch {
      return null;
    }
  }

  async adminLogin(email: string, password: string): Promise<AdminLoginResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const admin = await this.prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    if (
      !admin ||
      !admin.isActive ||
      !this.verifyPassword(password, admin.passwordHash)
    ) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const role = admin.role as AuthRole;
    const accessToken = this.signAccessToken({
      sub: admin.id,
      role,
      email: admin.email,
      name: admin.name,
    });

    this.logger.log(`Admin authenticated: ${admin.id} (${admin.role})`);

    return {
      accessToken,
      expiresInSeconds: AuthService.DEFAULT_TOKEN_TTL_SECONDS,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role,
      },
    };
  }

  async getCurrentUser(user: AuthUserPayload) {
    if (isAdminRole(user.role)) {
      const admin = await this.prisma.adminUser.findUnique({
        where: { id: user.sub },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
        },
      });
      if (!admin || !admin.isActive) {
        throw new UnauthorizedException("Admin session is no longer active.");
      }
      return { type: "ADMIN", user: admin };
    }

    const member = await this.prisma.member.findUnique({
      where: { id: user.sub },
      select: {
        id: true,
        membershipId: true,
        nameTa: true,
        nameEn: true,
        mobile: true,
        district: true,
        kulam: true,
        status: true,
        photoUrl: true,
      },
    });
    if (!member) {
      throw new UnauthorizedException("Member session is no longer valid.");
    }
    return { type: "MEMBER", user: member };
  }

  private isValidSetupKey(providedKey?: string): boolean {
    const provided = providedKey?.trim();
    if (!provided) {
      return false;
    }
    const configuredKey =
      this.configService.get<string>("ADMIN_SETUP_KEY")?.trim() ||
      this.configService.get<string>("ADMIN_SEED_PASSWORD")?.trim();
    if (!configuredKey || configuredKey === "your value here") {
      return false;
    }
    const a = Buffer.from(provided, "utf8");
    const b = Buffer.from(configuredKey, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  async setupOrResetAdminPassword(dto: AdminSetupPasswordDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const totalAdmins = await this.prisma.adminUser.count();

    if (totalAdmins > 0 && !this.isValidSetupKey(dto.setupKey)) {
      throw new ForbiddenException(
        "Valid Admin Setup Key is required to set or reset password when an admin account already exists.",
      );
    }

    const passwordHash = this.hashPassword(dto.newPassword);
    const displayName = dto.name?.trim() || "Kurumbar Admin";

    const admin = await this.prisma.adminUser.upsert({
      where: { email: normalizedEmail },
      update: {
        passwordHash,
        isActive: true,
      },
      create: {
        email: normalizedEmail,
        name: displayName,
        passwordHash,
        role: totalAdmins === 0 ? AdminRole.SUPER_ADMIN : AdminRole.MODERATOR,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    this.logger.log(
      `Admin password set/reset for ${admin.email} (${admin.id})`,
    );
    return {
      success: true,
      message: "Password has been set successfully. You can now sign in.",
      admin,
    };
  }

  async changeAdminPassword(dto: AdminChangePasswordDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        "New password must be different from current password.",
      );
    }

    const admin = await this.prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    if (
      !admin ||
      !admin.isActive ||
      !this.verifyPassword(dto.currentPassword, admin.passwordHash)
    ) {
      throw new UnauthorizedException("Invalid email or current password.");
    }

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: this.hashPassword(dto.newPassword) },
    });

    this.logger.log(`Admin password changed for ${admin.email} (${admin.id})`);
    return {
      success: true,
      message: "Password updated successfully.",
    };
  }

  async listAdminUsers() {
    return this.prisma.adminUser.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
  }

  async createAdminUser(dto: CreateAdminUserDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException(
        `Admin account already exists for ${normalizedEmail}`,
      );
    }

    const role =
      dto.role === "SUPER_ADMIN" ? AdminRole.SUPER_ADMIN : AdminRole.MODERATOR;

    const created = await this.prisma.adminUser.create({
      data: {
        email: normalizedEmail,
        name: dto.name.trim(),
        passwordHash: this.hashPassword(dto.password),
        role,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    this.logger.log(
      `Created new admin user ${created.email} (${created.role})`,
    );
    return created;
  }
}
