import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import * as crypto from "crypto";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateMatrimonyDto } from "./dto/create-matrimony.dto";
import { UpdateMatrimonyDto } from "./dto/update-matrimony.dto";
import { QueryMatrimonyDto } from "./dto/query-matrimony.dto";
import { UpdateMatrimonyHoroscopeDto } from "./dto/update-matrimony-horoscope.dto";
import { Gender, MatrimonyStatus } from "src/prisma/generated/enums";
import { MatrimonyProfile, Prisma } from "src/prisma/generated/client";
import {
  validateMediaUrl as sharedValidateMediaUrl,
  ValidateMediaUrlOptions,
} from "src/common/utils/media-url.util";

export interface SerializedMatrimonyProfile extends Omit<
  MatrimonyProfile,
  "rasiChart" | "navamsamChart" | "horoscopeUrl"
> {
  horoscopeUrl: string | null;
  maskedPhone: string;
  isPhoneVisible: boolean;
  hasHoroscope: boolean;
  rasiChart: string[] | null;
  navamsamChart: string[] | null;
}

type MatrimonySerializableRecord = Omit<MatrimonyProfile, "horoscopeUrl"> & {
  horoscopeUrl?: string | null;
};

@Injectable()
export class MatrimonyService {
  private readonly logger = new Logger(MatrimonyService.name);
  static readonly MAX_ID_RETRIES = 5;

  constructor(private readonly prisma: PrismaService) {}

  generateProfileId(gender: Gender): string {
    const genderPrefix =
      gender === Gender.MALE ? "M" : gender === Gender.FEMALE ? "F" : "O";
    const randomSuffix = crypto.randomInt(100000, 1000000);
    return `KMP-${genderPrefix}-${randomSuffix}`;
  }

  maskPhoneNumber(rawPhone: string | null | undefined): string {
    if (!rawPhone || !rawPhone.trim()) {
      return "**********";
    }
    const digitsOnly = rawPhone.replace(/\D/g, "");
    const normalized =
      digitsOnly.length === 12 && digitsOnly.startsWith("91")
        ? digitsOnly.slice(2)
        : digitsOnly;

    if (normalized.length >= 10) {
      return `${normalized.slice(0, 5)}${"*".repeat(normalized.length - 5)}`;
    }
    if (normalized.length >= 6) {
      return `${normalized.slice(0, 4)}${"*".repeat(normalized.length - 4)}`;
    }
    if (normalized.length >= 3) {
      return `${normalized.slice(0, 2)}${"*".repeat(Math.max(4, normalized.length - 2))}`;
    }
    return "**********";
  }

  validateMediaUrl(
    value: string | null | undefined,
    fieldName: string,
    options: ValidateMediaUrlOptions = { allowPdf: true },
  ): string | null {
    return sharedValidateMediaUrl(value, fieldName, options);
  }

  normalizeChartInput(chart: string[] | undefined): string[] | null {
    if (!chart) {
      return null;
    }
    if (chart.length !== 12) {
      throw new BadRequestException(
        "Horoscope chart must contain exactly 12 houses.",
      );
    }
    const cleaned = chart.map((cell) =>
      typeof cell === "string" ? cell.trim().slice(0, 40) : "",
    );
    return cleaned.some((cell) => cell.length > 0) ? cleaned : null;
  }

  extractChart(raw: Prisma.JsonValue | null | undefined): string[] | null {
    if (!Array.isArray(raw) || raw.length !== 12) {
      return null;
    }
    return raw.map((cell) => (typeof cell === "string" ? cell.trim() : ""));
  }

  serializeProfile(
    profile: MatrimonySerializableRecord,
    options?: { isAuthenticated?: boolean },
  ): SerializedMatrimonyProfile {
    const hasHoroscope = Boolean(
      profile.hasHoroscope ||
      (profile.horoscopeUrl && profile.horoscopeUrl.trim().length > 0),
    );
    const isAuthenticated = Boolean(options?.isAuthenticated);
    const isPhoneVisible =
      profile.status === MatrimonyStatus.APPROVED && hasHoroscope;
    const maskedPhone = this.maskPhoneNumber(profile.contactPhone);

    return {
      ...profile,
      horoscopeUrl: isAuthenticated ? (profile.horoscopeUrl ?? null) : null,
      contactPhone: isPhoneVisible ? profile.contactPhone : maskedPhone,
      maskedPhone,
      isPhoneVisible,
      hasHoroscope,
      rasiChart: this.extractChart(profile.rasiChart),
      navamsamChart: this.extractChart(profile.navamsamChart),
    };
  }

  private normalizePhoneDigits(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    return digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits;
  }

  async create(dto: CreateMatrimonyDto): Promise<SerializedMatrimonyProfile> {
    const photoUrl = this.validateMediaUrl(dto.photoUrl, "photoUrl", {
      allowPdf: false,
    });
    const horoscopeUrl = this.validateMediaUrl(
      dto.horoscopeUrl,
      "horoscopeUrl",
      { allowPdf: true },
    );
    const rasiChart = this.normalizeChartInput(dto.rasiChart);
    const navamsamChart = this.normalizeChartInput(dto.navamsamChart);

    for (
      let attempt = 0;
      attempt < MatrimonyService.MAX_ID_RETRIES;
      attempt++
    ) {
      const profileId = this.generateProfileId(dto.gender);
      try {
        const profile = await this.prisma.matrimonyProfile.create({
          data: {
            profileId,
            nameTa: dto.nameTa.trim(),
            nameEn: dto.nameEn.trim(),
            gender: dto.gender,
            age: dto.age,
            dob: dto.dob?.trim() || null,
            birthTime: dto.birthTime?.trim() || null,
            height: dto.height?.trim() || null,
            education: dto.education.trim(),
            profession: dto.profession.trim(),
            income: dto.income?.trim() || null,
            kulam: dto.kulam.trim(),
            subKulam: dto.subKulam?.trim() || null,
            kuladeivam: dto.kuladeivam?.trim() || null,
            raasi: dto.raasi?.trim() || null,
            nakshatram: dto.nakshatram?.trim() || null,
            lagnam: dto.lagnam?.trim() || null,
            dosham: dto.dosham?.trim() || null,
            siblings: dto.siblings?.trim() || null,
            district: dto.district.trim(),
            city: dto.city?.trim() || null,
            fatherName: dto.fatherName?.trim() || null,
            motherName: dto.motherName?.trim() || null,
            contactPhone: dto.contactPhone.trim(),
            photoUrl,
            horoscopeDate: dto.horoscopeDate?.trim() || null,
            horoscopeUrl,
            horoscopeFileName: dto.horoscopeFileName?.trim() || null,
            hasHoroscope: Boolean(horoscopeUrl),
            rasiChart: rasiChart ?? Prisma.JsonNull,
            navamsamChart: navamsamChart ?? Prisma.JsonNull,
            expectations: dto.expectations?.trim() || null,
            status: MatrimonyStatus.PENDING,
            approvedAt: null,
          },
        });

        this.logger.log(`Created matrimony profile: ${profile.profileId}`);
        return this.serializeProfile(profile);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002" &&
          attempt < MatrimonyService.MAX_ID_RETRIES - 1
        ) {
          continue;
        }
        throw error;
      }
    }

    throw new ConflictException(
      "Unable to allocate a unique matrimony profile ID. Please retry.",
    );
  }

  async findAll(query: QueryMatrimonyDto, isAdmin: boolean = false) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit =
      query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.MatrimonyProfileWhereInput = {};

    // Only authenticated admins can browse PENDING/REJECTED/MARRIED or includeAll
    if (isAdmin) {
      if (query.status) {
        where.status = query.status;
      } else if (!query.includeAll) {
        where.status = MatrimonyStatus.APPROVED;
      }
    } else {
      where.status = MatrimonyStatus.APPROVED;
    }

    if (query.gender) {
      where.gender = query.gender;
    }

    if (query.kulam && query.kulam.trim() !== "ALL") {
      where.kulam = {
        contains: query.kulam.trim(),
        mode: "insensitive",
      };
    }

    if (query.district && query.district.trim() !== "ALL") {
      where.district = {
        contains: query.district.trim(),
        mode: "insensitive",
      };
    }

    if (query.search && query.search.trim()) {
      const search = query.search.trim();
      where.OR = [
        { nameTa: { contains: search, mode: "insensitive" } },
        { nameEn: { contains: search, mode: "insensitive" } },
        { education: { contains: search, mode: "insensitive" } },
        { profession: { contains: search, mode: "insensitive" } },
        { kulam: { contains: search, mode: "insensitive" } },
        { profileId: { contains: search, mode: "insensitive" } },
      ];
    }

    // Omit heavy base64 horoscopeUrl from list responses (detail endpoint loads it)
    const [rawItems, total] = await Promise.all([
      this.prisma.matrimonyProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          profileId: true,
          nameTa: true,
          nameEn: true,
          gender: true,
          age: true,
          dob: true,
          birthTime: true,
          height: true,
          education: true,
          profession: true,
          income: true,
          kulam: true,
          subKulam: true,
          kuladeivam: true,
          raasi: true,
          nakshatram: true,
          lagnam: true,
          dosham: true,
          siblings: true,
          district: true,
          city: true,
          fatherName: true,
          motherName: true,
          contactPhone: true,
          photoUrl: true,
          horoscopeDate: true,
          horoscopeFileName: true,
          hasHoroscope: true,
          rasiChart: true,
          navamsamChart: true,
          expectations: true,
          status: true,
          approvedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.matrimonyProfile.count({ where }),
    ]);

    return {
      items: rawItems.map((item) =>
        this.serializeProfile(item, { isAuthenticated: isAdmin }),
      ),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private async findRawByIdOrProfileId(
    identifier: string,
  ): Promise<MatrimonyProfile> {
    const trimmed = identifier.trim();
    const byId = await this.prisma.matrimonyProfile.findUnique({
      where: { id: trimmed },
    });
    if (byId) {
      return byId;
    }

    const byProfileId = await this.prisma.matrimonyProfile.findFirst({
      where: {
        profileId: {
          equals: trimmed,
          mode: "insensitive",
        },
      },
    });
    if (byProfileId) {
      return byProfileId;
    }

    throw new NotFoundException(
      `Matrimony profile "${identifier}" was not found.`,
    );
  }

  async findById(
    id: string,
    isAdmin: boolean = false,
    isAuthenticated: boolean = false,
  ): Promise<SerializedMatrimonyProfile> {
    const profile = await this.prisma.matrimonyProfile.findUnique({
      where: { id },
    });

    if (!profile || (!isAdmin && profile.status !== MatrimonyStatus.APPROVED)) {
      throw new NotFoundException(
        `Matrimony profile with ID "${id}" was not found.`,
      );
    }

    return this.serializeProfile(profile, { isAuthenticated });
  }

  async findByProfileId(
    profileId: string,
    isAdmin: boolean = false,
    isAuthenticated: boolean = false,
  ): Promise<SerializedMatrimonyProfile> {
    const trimmed = profileId.trim();
    const profile = await this.prisma.matrimonyProfile.findFirst({
      where: {
        profileId: {
          equals: trimmed,
          mode: "insensitive",
        },
      },
    });

    if (!profile || (!isAdmin && profile.status !== MatrimonyStatus.APPROVED)) {
      throw new NotFoundException(
        `Matrimony profile "${profileId}" was not found.`,
      );
    }

    return this.serializeProfile(profile, { isAuthenticated });
  }

  async updateHoroscope(
    identifier: string,
    dto: UpdateMatrimonyHoroscopeDto,
    isAdmin: boolean = false,
  ): Promise<SerializedMatrimonyProfile> {
    const existing = await this.findRawByIdOrProfileId(identifier);

    // Require admin auth OR exact registered contactPhone proof from profile owner
    if (!isAdmin) {
      const providedDigits = dto.contactPhone
        ? this.normalizePhoneDigits(dto.contactPhone)
        : "";
      const storedDigits = this.normalizePhoneDigits(existing.contactPhone);
      if (!providedDigits || providedDigits !== storedDigits) {
        throw new ForbiddenException(
          "Registered contact phone verification (or Admin authentication) is required to update this horoscope.",
        );
      }
    }

    const horoscopeUrl = this.validateMediaUrl(
      dto.horoscopeUrl,
      "horoscopeUrl",
      { allowPdf: true },
    );
    if (!horoscopeUrl) {
      throw new BadRequestException("Horoscope file (ஜாதகம்) is required.");
    }

    const updateData: Prisma.MatrimonyProfileUpdateInput = {
      horoscopeUrl,
      hasHoroscope: true,
    };

    if (dto.horoscopeFileName !== undefined) {
      updateData.horoscopeFileName = dto.horoscopeFileName?.trim() || null;
    }
    if (dto.horoscopeDate !== undefined) {
      updateData.horoscopeDate = dto.horoscopeDate?.trim() || null;
    }
    if (dto.raasi !== undefined) {
      updateData.raasi = dto.raasi?.trim() || null;
    }
    if (dto.nakshatram !== undefined) {
      updateData.nakshatram = dto.nakshatram?.trim() || null;
    }
    if (dto.lagnam !== undefined) {
      updateData.lagnam = dto.lagnam?.trim() || null;
    }
    if (dto.dosham !== undefined) {
      updateData.dosham = dto.dosham?.trim() || null;
    }
    if (dto.rasiChart !== undefined) {
      const normalized = this.normalizeChartInput(dto.rasiChart);
      updateData.rasiChart = normalized ?? Prisma.JsonNull;
    }
    if (dto.navamsamChart !== undefined) {
      const normalized = this.normalizeChartInput(dto.navamsamChart);
      updateData.navamsamChart = normalized ?? Prisma.JsonNull;
    }

    if (existing.status === MatrimonyStatus.REJECTED) {
      updateData.status = MatrimonyStatus.PENDING;
      updateData.approvedAt = null;
    }

    const updated = await this.prisma.matrimonyProfile.update({
      where: { id: existing.id },
      data: updateData,
    });

    this.logger.log(`Updated horoscope for profile ${updated.profileId}`);
    return this.serializeProfile(updated);
  }

  async update(
    id: string,
    dto: UpdateMatrimonyDto,
  ): Promise<SerializedMatrimonyProfile> {
    const existing = await this.findRawByIdOrProfileId(id);
    const { rasiChart, navamsamChart, ...rest } = dto;
    const data: Prisma.MatrimonyProfileUpdateInput = Object.fromEntries(
      Object.entries(rest).filter(([, v]) => v !== undefined),
    );
    if (rasiChart !== undefined) {
      data.rasiChart = this.normalizeChartInput(rasiChart) ?? Prisma.JsonNull;
    }
    if (navamsamChart !== undefined) {
      data.navamsamChart =
        this.normalizeChartInput(navamsamChart) ?? Prisma.JsonNull;
    }
    const updated = await this.prisma.matrimonyProfile.update({
      where: { id: existing.id },
      data,
    });
    this.logger.log(`Updated matrimony profile ${updated.profileId}`);
    return this.serializeProfile(updated);
  }

  async updateStatus(
    id: string,
    status: MatrimonyStatus,
  ): Promise<SerializedMatrimonyProfile> {
    const existing = await this.findRawByIdOrProfileId(id);

    const hasUploadedHoroscope = Boolean(
      existing.hasHoroscope ||
      (existing.horoscopeUrl && existing.horoscopeUrl.trim().length > 0),
    );

    if (status === MatrimonyStatus.APPROVED && !hasUploadedHoroscope) {
      throw new BadRequestException(
        "Cannot approve matrimony profile without an uploaded horoscope (ஜாதகம் பதிவேற்றம் செய்யாமல் அங்கீகரிக்க முடியாது).",
      );
    }

    const updated = await this.prisma.matrimonyProfile.update({
      where: { id: existing.id },
      data: {
        status,
        hasHoroscope: hasUploadedHoroscope,
        approvedAt: status === MatrimonyStatus.APPROVED ? new Date() : null,
      },
    });

    this.logger.log(`Updated profile ${updated.profileId} status to ${status}`);
    return this.serializeProfile(updated);
  }

  async remove(id: string) {
    const existing = await this.findRawByIdOrProfileId(id);
    await this.prisma.matrimonyProfile.delete({ where: { id: existing.id } });
    this.logger.log(`Deleted matrimony profile ${existing.profileId}`);
    return { deleted: true, id: existing.id };
  }
}
