import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateMatrimonyDto } from "./dto/create-matrimony.dto";
import { QueryMatrimonyDto } from "./dto/query-matrimony.dto";
import { UpdateMatrimonyHoroscopeDto } from "./dto/update-matrimony-horoscope.dto";
import { Gender, MatrimonyStatus } from "src/prisma/generated/enums";
import { MatrimonyProfile, Prisma } from "src/prisma/generated/client";

const MAX_MEDIA_URL_LENGTH = 6 * 1024 * 1024; // ~6MB base64 ceiling

export interface SerializedMatrimonyProfile extends Omit<
  MatrimonyProfile,
  "rasiChart" | "navamsamChart"
> {
  maskedPhone: string;
  isPhoneVisible: boolean;
  hasHoroscope: boolean;
  rasiChart: string[] | null;
  navamsamChart: string[] | null;
}

@Injectable()
export class MatrimonyService {
  private readonly logger = new Logger(MatrimonyService.name);

  constructor(private readonly prisma: PrismaService) {}

  generateProfileId(gender: Gender): string {
    const genderPrefix =
      gender === Gender.MALE ? "M" : gender === Gender.FEMALE ? "F" : "O";
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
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
  ): string | null {
    const trimmed = value?.trim();
    if (!trimmed) {
      return null;
    }
    if (trimmed.length > MAX_MEDIA_URL_LENGTH) {
      throw new BadRequestException(
        `${fieldName} exceeds the maximum allowed payload size.`,
      );
    }
    const isAllowedScheme =
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
        trimmed,
      ) ||
      /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(trimmed) ||
      /^https?:\/\/\S+$/i.test(trimmed) ||
      /^\/\S+$/.test(trimmed);

    if (!isAllowedScheme) {
      throw new BadRequestException(
        `${fieldName} must be a valid image/PDF data URL or http(s)/relative path.`,
      );
    }
    return trimmed;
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
      typeof cell === "string" ? cell.trim() : "",
    );
    return cleaned.some((cell) => cell.length > 0) ? cleaned : null;
  }

  extractChart(raw: Prisma.JsonValue | null | undefined): string[] | null {
    if (!Array.isArray(raw) || raw.length !== 12) {
      return null;
    }
    return raw.map((cell) => (typeof cell === "string" ? cell.trim() : ""));
  }

  serializeProfile(profile: MatrimonyProfile): SerializedMatrimonyProfile {
    const hasHoroscope = Boolean(
      profile.horoscopeUrl && profile.horoscopeUrl.trim().length > 0,
    );
    const isPhoneVisible =
      profile.status === MatrimonyStatus.APPROVED && hasHoroscope;
    const maskedPhone = this.maskPhoneNumber(profile.contactPhone);

    return {
      ...profile,
      contactPhone: isPhoneVisible ? profile.contactPhone : maskedPhone,
      maskedPhone,
      isPhoneVisible,
      hasHoroscope,
      rasiChart: this.extractChart(profile.rasiChart),
      navamsamChart: this.extractChart(profile.navamsamChart),
    };
  }

  async create(dto: CreateMatrimonyDto): Promise<SerializedMatrimonyProfile> {
    const profileId = this.generateProfileId(dto.gender);
    const photoUrl = this.validateMediaUrl(dto.photoUrl, "photoUrl");
    const horoscopeUrl = this.validateMediaUrl(
      dto.horoscopeUrl,
      "horoscopeUrl",
    );
    const rasiChart = this.normalizeChartInput(dto.rasiChart);
    const navamsamChart = this.normalizeChartInput(dto.navamsamChart);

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
        rasiChart: rasiChart ?? Prisma.JsonNull,
        navamsamChart: navamsamChart ?? Prisma.JsonNull,
        expectations: dto.expectations?.trim() || null,
        status: MatrimonyStatus.PENDING,
        approvedAt: null,
      },
    });

    this.logger.log(
      `Created matrimony profile: ${profile.nameEn} (${profile.profileId})`,
    );
    return this.serializeProfile(profile);
  }

  async findAll(query: QueryMatrimonyDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.MatrimonyProfileWhereInput = {};

    if (query.status) {
      where.status = query.status;
    } else if (!query.includeAll) {
      // Default to approved for public queries unless explicitly overridden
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

    const [rawItems, total] = await Promise.all([
      this.prisma.matrimonyProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.matrimonyProfile.count({ where }),
    ]);

    return {
      items: rawItems.map((item) => this.serializeProfile(item)),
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

  async findById(id: string): Promise<SerializedMatrimonyProfile> {
    const profile = await this.prisma.matrimonyProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException(
        `Matrimony profile with ID "${id}" was not found.`,
      );
    }

    return this.serializeProfile(profile);
  }

  async findByProfileId(
    profileId: string,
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

    if (!profile) {
      throw new NotFoundException(
        `Matrimony profile "${profileId}" was not found.`,
      );
    }

    return this.serializeProfile(profile);
  }

  async updateHoroscope(
    identifier: string,
    dto: UpdateMatrimonyHoroscopeDto,
  ): Promise<SerializedMatrimonyProfile> {
    const existing = await this.findRawByIdOrProfileId(identifier);
    const horoscopeUrl = this.validateMediaUrl(
      dto.horoscopeUrl,
      "horoscopeUrl",
    );
    if (!horoscopeUrl) {
      throw new BadRequestException("Horoscope file (ஜாதகம்) is required.");
    }

    const updateData: Prisma.MatrimonyProfileUpdateInput = {
      horoscopeUrl,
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

    this.logger.log(
      `Updated horoscope for profile ${updated.profileId} (${updated.id})`,
    );
    return this.serializeProfile(updated);
  }

  async updateStatus(
    id: string,
    status: MatrimonyStatus,
  ): Promise<SerializedMatrimonyProfile> {
    const existing = await this.findRawByIdOrProfileId(id);

    if (
      status === MatrimonyStatus.APPROVED &&
      (!existing.horoscopeUrl || existing.horoscopeUrl.trim().length === 0)
    ) {
      throw new BadRequestException(
        "Cannot approve matrimony profile without an uploaded horoscope (ஜாதகம் பதிவேற்றம் செய்யாமல் அங்கீகரிக்க முடியாது).",
      );
    }

    const updated = await this.prisma.matrimonyProfile.update({
      where: { id: existing.id },
      data: {
        status,
        approvedAt: status === MatrimonyStatus.APPROVED ? new Date() : null,
      },
    });

    this.logger.log(`Updated profile ${updated.profileId} status to ${status}`);
    return this.serializeProfile(updated);
  }
}
