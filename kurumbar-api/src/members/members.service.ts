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
import { UpdateMemberDto } from "./dto/update-member.dto";
import { QueryMembersDto } from "./dto/query-members.dto";
import { MemberStatus, Gender } from "src/prisma/generated/enums";
import { validateMediaUrl } from "src/common/utils/media-url.util";

/**
 * Complete unique 2-character district codes across all 38 Tamil Nadu districts
 * (matches both English and Tamil district names unambiguously).
 */
const TN_DISTRICT_CODE_MAP: ReadonlyArray<readonly [string[], string]> = [
  [["ariyalur", "அரியலூர்"], "AR"],
  [["chengalpattu", "செங்கல்பட்டு"], "CG"],
  [["chennai", "சென்னை"], "CH"],
  [["coimbatore", "கோயம்புத்தூர்", "கோவை"], "CB"],
  [["cuddalore", "கடலூர்"], "CU"],
  [["dharmapuri", "தருமபுரி", "தர்மபுரி"], "DH"],
  [["dindigul", "திண்டுக்கல்"], "DG"],
  [["erode", "ஈரோடு"], "ER"],
  [["kallakurichi", "கள்ளக்குறிச்சி"], "KL"],
  [["kanchipuram", "காஞ்சிபுரம்"], "KC"],
  [["kanyakumari", "கன்னியாகுமரி"], "KK"],
  [["karur", "கரூர்"], "KR"],
  [["krishnagiri", "கிருஷ்ணகிரி"], "KG"],
  [["madurai", "மதுரை"], "MD"],
  [["mayiladuthurai", "மயிலாடுதுறை"], "MY"],
  [["nagapattinam", "நாகப்பட்டினம்"], "NG"],
  [["namakkal", "நாமக்கல்"], "NM"],
  [["nilgiris", "நீலகிரி", "ooty"], "NL"],
  [["perambalur", "பெரம்பலூர்"], "PB"],
  [["pudukkottai", "புதுக்கோட்டை"], "PD"],
  [["ramanathapuram", "இராமநாதபுரம்", "ராமநாதபுரம்"], "RM"],
  [["ranipet", "ராணிப்பேட்டை"], "RP"],
  [["salem", "சேலம்"], "SL"],
  [["sivaganga", "சிவகங்கை"], "SG"],
  [["tenkasi", "தென்காசி"], "TK"],
  [["thanjavur", "தஞ்சாவூர்"], "TJ"],
  [["theni", "தேனி"], "TH"],
  [["thoothukudi", "தூத்துக்குடி", "tuticorin"], "TT"],
  [["tiruchirappalli", "trichy", "திருச்சிராப்பள்ளி", "திருச்சி"], "TC"],
  [["tirunelveli", "திருநெல்வேலி"], "TV"],
  [["tirupathur", "திருப்பத்தூர்"], "TP"],
  [["tiruppur", "திருப்பூர்"], "TR"],
  [["tiruvallur", "திருவள்ளூர்"], "TL"],
  [["tiruvannamalai", "திருவண்ணாமலை"], "TM"],
  [["tiruvarur", "திருவாரூர்"], "TU"],
  [["vellore", "வேலூர்"], "VL"],
  [["viluppuram", "villupuram", "விழுப்புரம்"], "VP"],
  [["virudhunagar", "விருதுநகர்"], "VN"],
];

const PUBLIC_VERIFY_SELECT = {
  id: true,
  membershipId: true,
  nameTa: true,
  nameEn: true,
  fatherName: true,
  district: true,
  constituency: true,
  kulam: true,
  status: true,
  createdAt: true,
  photoUrl: true,
} as const;

@Injectable()
export class MembersService {
  private readonly logger = new Logger(MembersService.name);
  static readonly MAX_ID_RETRIES = 5;

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates a unique, standardized Kurumbar Membership ID
   * Format: TN[DistrictCode][M/F/O][6-digit numeric suffix] e.g. TNSLM482910
   */
  generateMembershipId(district: string, gender: Gender): string {
    const lower = district.trim().toLowerCase();
    const matched = TN_DISTRICT_CODE_MAP.find(([aliases]) =>
      aliases.some((alias) => lower.includes(alias)),
    );

    let districtPrefix = matched ? matched[1] : "";
    if (!districtPrefix) {
      const asciiLetters = district.replace(/[^A-Za-z]/g, "");
      districtPrefix =
        asciiLetters.length >= 2
          ? asciiLetters.slice(0, 2).toUpperCase()
          : "TN";
    }

    const genderCode =
      gender === Gender.MALE ? "M" : gender === Gender.FEMALE ? "F" : "O";
    const randomSuffix = crypto.randomInt(100000, 1000000);
    return `TN${districtPrefix}${genderCode}${randomSuffix}`;
  }

  private isUniqueConstraintError(error: unknown, field: string): boolean {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
      return false;
    }
    if (error.code !== "P2002") {
      return false;
    }
    const target = error.meta?.target;
    if (Array.isArray(target)) {
      return target.some((entry) => String(entry).includes(field));
    }
    return String(target ?? error.message).includes(field);
  }

  async create(dto: CreateMemberDto) {
    const mobile = dto.mobile.trim();
    const photoUrl = validateMediaUrl(dto.photoUrl, "photoUrl", {
      allowPdf: false,
    });

    const existing = await this.prisma.member.findUnique({
      where: { mobile },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        "A member with this mobile number is already registered.",
      );
    }

    for (let attempt = 0; attempt < MembersService.MAX_ID_RETRIES; attempt++) {
      const membershipId = this.generateMembershipId(dto.district, dto.gender);
      try {
        const createdMember = await this.prisma.member.create({
          data: {
            membershipId,
            nameTa: dto.nameTa.trim(),
            nameEn: dto.nameEn.trim(),
            mobile,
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
            photoUrl,
            aadhaarMasked: dto.aadhaarMasked?.trim() || null,
            status: MemberStatus.PENDING,
          },
        });

        this.logger.log(`Registered new member: ${createdMember.membershipId}`);
        return createdMember;
      } catch (error) {
        if (this.isUniqueConstraintError(error, "mobile")) {
          throw new ConflictException(
            "A member with this mobile number is already registered.",
          );
        }
        if (
          this.isUniqueConstraintError(error, "membershipId") &&
          attempt < MembersService.MAX_ID_RETRIES - 1
        ) {
          continue;
        }
        throw error;
      }
    }

    throw new ConflictException(
      "Unable to allocate a unique membership ID. Please retry.",
    );
  }

  async findAll(query: QueryMembersDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit =
      query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 20;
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

  async findPublicVerificationByMembershipId(membershipId: string) {
    const member = await this.prisma.member.findUnique({
      where: { membershipId: membershipId.trim().toUpperCase() },
      select: PUBLIC_VERIFY_SELECT,
    });

    if (!member) {
      throw new NotFoundException(
        `Member with Membership ID "${membershipId}" was not found.`,
      );
    }

    return member;
  }

  async findByMembershipId(membershipId: string) {
    return this.findPublicVerificationByMembershipId(membershipId);
  }

  async update(id: string, dto: UpdateMemberDto) {
    await this.findById(id);
    const data = Object.fromEntries(
      Object.entries(dto).filter(([, v]) => v !== undefined),
    );
    const updated = await this.prisma.member.update({
      where: { id },
      data,
    });
    this.logger.log(`Updated member ${id}`);
    return updated;
  }

  async updateStatus(id: string, status: MemberStatus) {
    await this.findById(id);

    const updated = await this.prisma.member.update({
      where: { id },
      data: { status },
    });

    this.logger.log(`Updated member ${id} status to ${status}`);
    return updated;
  }

  async remove(id: string) {
    await this.findById(id);
    await this.prisma.member.delete({ where: { id } });
    this.logger.log(`Deleted member ${id}`);
    return { deleted: true, id };
  }
}
