import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
} from "@nestjs/common";
import * as crypto from "crypto";
import { Prisma } from "src/prisma/generated/client";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateMemberDto } from "./dto/create-member.dto";
import { QueryMembersDto } from "./dto/query-members.dto";
import { MemberStatus, Gender } from "src/prisma/generated/enums";

const TAMIL_DISTRICT_PREFIX: ReadonlyArray<readonly [string, string]> = [
  ["ஈரோடு", "ER"],
  ["சேலம்", "SA"],
  ["கோயம்புத்தூர்", "CO"],
  ["கோவை", "CO"],
  ["திருப்பூர்", "TI"],
  ["நாமக்கல்", "NA"],
  ["கரூர்", "KA"],
  ["திண்டுக்கல்", "DI"],
  ["தருமபுரி", "DH"],
  ["கிருஷ்ணகிரி", "KR"],
  ["மதுரை", "MA"],
  ["திருச்சி", "TR"],
  ["சென்னை", "CH"],
  ["வேலூர்", "VE"],
  ["திருப்பத்தூர்", "TP"],
  ["புதுக்கோட்டை", "PU"],
  ["தேனி", "TH"],
  ["நீலகிரி", "NI"],
  ["விழுப்புரம்", "VI"],
  ["கடலூர்", "CU"],
  ["தஞ்சாவூர்", "TJ"],
  ["திருநெல்வேலி", "TN"],
];

@Injectable()
export class MembersService {
  private readonly logger = new Logger(MembersService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates a unique, standardized Kurumbar Membership ID
   * Format: TN[DistrictCode][M/F/O][6-digit numeric suffix] e.g. TNSAM482910
   */
  generateMembershipId(district: string, gender: Gender): string {
    const normalizedDistrict = district.trim();
    const asciiLetters = normalizedDistrict.replace(/[^A-Za-z]/g, "");
    let districtPrefix = "";

    if (asciiLetters.length >= 2) {
      districtPrefix = asciiLetters.slice(0, 2).toUpperCase();
    } else {
      const tamilMatch = TAMIL_DISTRICT_PREFIX.find(([ta]) =>
        normalizedDistrict.includes(ta),
      );
      districtPrefix = tamilMatch ? tamilMatch[1] : "TN";
    }

    const genderCode =
      gender === Gender.MALE ? "M" : gender === Gender.FEMALE ? "F" : "O";
    const randomSuffix = crypto.randomInt(100000, 1000000);
    return `TN${districtPrefix}${genderCode}${randomSuffix}`;
  }

  async create(dto: CreateMemberDto) {
    // Check if mobile already exists
    const existing = await this.prisma.member.findUnique({
      where: { mobile: dto.mobile.trim() },
    });

    if (existing) {
      throw new ConflictException(
        "A member with this mobile number is already registered.",
      );
    }

    const membershipId = this.generateMembershipId(dto.district, dto.gender);

    // Normalize empty strings to null defensively per repository standards
    const createdMember = await this.prisma.member.create({
      data: {
        membershipId,
        nameTa: dto.nameTa.trim(),
        nameEn: dto.nameEn.trim(),
        mobile: dto.mobile.trim(),
        gender: dto.gender,
        dob: dto.dob?.trim() || null,
        bloodGroup: dto.bloodGroup?.trim() || null,
        fatherName: dto.fatherName?.trim() || null,
        maritalStatus: dto.maritalStatus?.trim() || null,
        childrenMale: dto.childrenMale ?? 0,
        childrenFemale: dto.childrenFemale ?? 0,
        district: dto.district.trim(),
        constituency: dto.constituency?.trim() || null,
        address: dto.address.trim(),
        pincode: dto.pincode.trim(),
        kulam: dto.kulam.trim(),
        kuladeivam: dto.kuladeivam?.trim() || null,
        education: dto.education?.trim() || null,
        professionSector: dto.professionSector?.trim() || null,
        jobTitle: dto.jobTitle?.trim() || null,
        houseType: dto.houseType?.trim() || null,
        landAvailable: dto.landAvailable?.trim() || null,
        landDetails: dto.landDetails?.trim() || null,
        photoUrl: dto.photoUrl?.trim() || null,
        aadhaarMasked: dto.aadhaarMasked?.trim() || null,
        status: MemberStatus.PENDING,
      },
    });

    this.logger.log(
      `Registered new member: ${createdMember.nameEn} (${createdMember.membershipId})`,
    );

    return createdMember;
  }

  async findAll(query: QueryMembersDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.MemberWhereInput = {};

    if (query.status) {
      where.status = query.status;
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
        { mobile: { contains: search, mode: "insensitive" } },
        { membershipId: { contains: search, mode: "insensitive" } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.member.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string) {
    const member = await this.prisma.member.findUnique({
      where: { id },
    });

    if (!member) {
      throw new NotFoundException(`Member with ID "${id}" was not found.`);
    }

    return member;
  }

  async findByMembershipId(membershipId: string) {
    const member = await this.prisma.member.findUnique({
      where: { membershipId: membershipId.trim() },
    });

    if (!member) {
      throw new NotFoundException(
        `Member with Membership ID "${membershipId}" was not found.`,
      );
    }

    return member;
  }

  async findByMobile(mobile: string) {
    const cleaned = mobile.trim();
    const member = await this.prisma.member.findUnique({
      where: { mobile: cleaned },
    });

    if (!member) {
      throw new NotFoundException(
        `Member with mobile number "${cleaned}" was not found.`,
      );
    }

    return member;
  }

  async updateStatus(id: string, status: MemberStatus) {
    // Check if member exists
    await this.findById(id);

    const updated = await this.prisma.member.update({
      where: { id },
      data: { status },
    });

    this.logger.log(`Updated member ${id} status to ${status}`);
    return updated;
  }
}
