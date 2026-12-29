import { Test, TestingModule } from "@nestjs/testing";
import { MatrimonyService } from "./matrimony.service";
import { PrismaService } from "src/prisma/prisma.service";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Gender, MatrimonyStatus } from "src/prisma/generated/enums";
import { CreateMatrimonyDto } from "./dto/create-matrimony.dto";
import { Prisma } from "src/prisma/generated/client";

describe("MatrimonyService", () => {
  let service: MatrimonyService;
  let prismaMock: {
    matrimonyProfile: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let module: TestingModule;

  const sampleRasiChart = [
    "",
    "சனி",
    "",
    "",
    "",
    "ல சந் செ ரா",
    "",
    "சூ சு",
    "பு",
    "",
    "",
    "குரு கே",
  ];

  const sampleNavamsamChart = [
    "",
    "ரா",
    "சூ குரு சனி",
    "சு",
    "",
    "ல",
    "சந்",
    "கே",
    "",
    "பு செ",
    "",
    "",
  ];

  const mockApprovedProfile = {
    id: "clmat123456789",
    profileId: "KMP-M-101001",
    nameTa: "Dr. மனோஜ் V",
    nameEn: "Dr. Manoj V",
    gender: Gender.MALE,
    age: 28,
    dob: "13.11.1998",
    birthTime: "01:35 AM",
    height: "5.6 ft",
    education: "MASTER IN PHYSIOTHERAPY (MPT)",
    profession: "OWN CLINIC AT COIMBATORE",
    income: "1,00,000/-",
    kulam: "வேப்பங்குளம்",
    subKulam: null,
    kuladeivam: "ஸ்ரீ வீரப்பத்திர சுவாமி",
    raasi: "சிம்மம்",
    nakshatram: "பூரம்",
    lagnam: "சிம்மம்",
    dosham: "இல்லை",
    siblings: "மூத்த சகோதரி",
    district: "கோயம்புத்தூர்",
    city: "கோயம்புத்தூர்",
    fatherName: "S. விவேகானந்தன்",
    motherName: "V. நிர்மலா",
    contactPhone: "9865341289",
    photoUrl: "https://example.com/photo.jpg",
    horoscopeDate: "12.10.2025",
    horoscopeUrl: "data:image/jpeg;base64,AAAA",
    horoscopeFileName: "manoj_jathagam.jpg",
    hasHoroscope: true,
    rasiChart: sampleRasiChart,
    navamsamChart: sampleNavamsamChart,
    expectations: "பட்டதாரி மணமகள்",
    status: MatrimonyStatus.APPROVED,
    approvedAt: new Date("2025-10-13T00:00:00Z"),
    createdAt: new Date("2025-10-12T00:00:00Z"),
    updatedAt: new Date("2025-10-13T00:00:00Z"),
  };

  const mockPendingProfile = {
    ...mockApprovedProfile,
    id: "clmatpending01",
    profileId: "KMP-M-105001",
    status: MatrimonyStatus.PENDING,
    approvedAt: null,
  };

  const mockPendingWithoutHoroscope = {
    ...mockPendingProfile,
    id: "clmatnohoro01",
    profileId: "KMP-M-106001",
    horoscopeUrl: null,
    horoscopeFileName: null,
    hasHoroscope: false,
  };

  beforeEach(async () => {
    prismaMock = {
      matrimonyProfile: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    module = await Test.createTestingModule({
      providers: [
        MatrimonyService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<MatrimonyService>(MatrimonyService);
  });

  afterEach(async () => {
    if (module) {
      await module.close();
    }
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("generateProfileId", () => {
    it("should format 6-digit profile ID with gender code", () => {
      expect(service.generateProfileId(Gender.MALE)).toMatch(/^KMP-M-\d{6}$/);
      expect(service.generateProfileId(Gender.FEMALE)).toMatch(/^KMP-F-\d{6}$/);
      expect(service.generateProfileId(Gender.OTHER)).toMatch(/^KMP-O-\d{6}$/);
    });
  });

  describe("maskPhoneNumber", () => {
    it("should keep first 5 digits and mask remaining digits for 10-digit Indian numbers", () => {
      expect(service.maskPhoneNumber("9865341289")).toBe("98653*****");
    });

    it("should normalize +91 country code before masking", () => {
      expect(service.maskPhoneNumber("+91 98653-41289")).toBe("98653*****");
    });

    it("should mask medium-length, short, and empty numbers safely without leaking full digits", () => {
      expect(service.maskPhoneNumber("9865341")).toBe("9865***");
      expect(service.maskPhoneNumber("9865")).toBe("98****");
      expect(service.maskPhoneNumber("98")).toBe("**********");
      expect(service.maskPhoneNumber("")).toBe("**********");
      expect(service.maskPhoneNumber("   ")).toBe("**********");
      expect(service.maskPhoneNumber(null)).toBe("**********");
    });
  });

  describe("validateMediaUrl", () => {
    it("should accept valid base64 images, base64 PDFs, https URLs, and relative paths", () => {
      expect(
        service.validateMediaUrl("data:image/png;base64,ABC123==", "photoUrl"),
      ).toBe("data:image/png;base64,ABC123==");
      expect(
        service.validateMediaUrl(
          "data:application/pdf;base64,JVBERi0=",
          "horoscopeUrl",
        ),
      ).toBe("data:application/pdf;base64,JVBERi0=");
      expect(
        service.validateMediaUrl("https://cdn.example.com/a.jpg", "photoUrl"),
      ).toBe("https://cdn.example.com/a.jpg");
      expect(
        service.validateMediaUrl("/images/realistic/sample.jpg", "photoUrl"),
      ).toBe("/images/realistic/sample.jpg");
      expect(service.validateMediaUrl("   ", "photoUrl")).toBeNull();
    });

    it("should reject dangerous schemes, protocol-relative URLs, and PDFs in image-only fields", () => {
      expect(() =>
        service.validateMediaUrl("javascript:alert(1)", "horoscopeUrl"),
      ).toThrow(BadRequestException);
      expect(() =>
        service.validateMediaUrl("//evil.example/a.jpg", "photoUrl"),
      ).toThrow(BadRequestException);
      expect(() =>
        service.validateMediaUrl(
          "data:application/pdf;base64,JVBERi0=",
          "photoUrl",
          { allowPdf: false },
        ),
      ).toThrow(BadRequestException);
    });

    it("should reject oversized media payloads", () => {
      const oversized = `data:image/jpeg;base64,${"A".repeat(6 * 1024 * 1024 + 10)}`;
      expect(() => service.validateMediaUrl(oversized, "horoscopeUrl")).toThrow(
        BadRequestException,
      );
    });
  });

  describe("serializeProfile", () => {
    it("should reveal full contactPhone only when APPROVED and hasHoroscope is true", () => {
      const serialized = service.serializeProfile(mockApprovedProfile);
      expect(serialized.isPhoneVisible).toBe(true);
      expect(serialized.hasHoroscope).toBe(true);
      expect(serialized.contactPhone).toBe("9865341289");
      expect(serialized.maskedPhone).toBe("98653*****");
    });

    it("should mask contactPhone when status is PENDING even if horoscope is uploaded", () => {
      const serialized = service.serializeProfile(mockPendingProfile);
      expect(serialized.isPhoneVisible).toBe(false);
      expect(serialized.hasHoroscope).toBe(true);
      expect(serialized.contactPhone).toBe("98653*****");
    });

    it("should mask contactPhone when status is APPROVED but horoscope is missing", () => {
      const serialized = service.serializeProfile({
        ...mockApprovedProfile,
        horoscopeUrl: null,
        hasHoroscope: false,
      });
      expect(serialized.isPhoneVisible).toBe(false);
      expect(serialized.hasHoroscope).toBe(false);
      expect(serialized.contactPhone).toBe("98653*****");
    });
  });

  describe("create", () => {
    const createDto: CreateMatrimonyDto = {
      nameTa: "Dr. மனோஜ் V",
      nameEn: "Dr. Manoj V",
      gender: Gender.MALE,
      age: 27,
      dob: "13.11.1998",
      birthTime: "01:35 AM",
      height: "5.6 ft",
      education: "MASTER IN PHYSIOTHERAPY (MPT)",
      profession: "OWN CLINIC AT COIMBATORE",
      income: "1,00,000/-",
      kulam: "வேப்பங்குளம்",
      kuladeivam: "ஸ்ரீ வீரப்பத்திர சுவாமி",
      raasi: "சிம்மம்",
      nakshatram: "பூரம்",
      lagnam: "சிம்மம்",
      dosham: "இல்லை",
      siblings: "மூத்த சகோதரி",
      district: "கோயம்புத்தூர்",
      city: "கோயம்புத்தூர்",
      fatherName: "S. விவேகானந்தன்",
      motherName: "V. நிர்மலா",
      contactPhone: "9865341289",
      horoscopeDate: "12.10.2025",
      horoscopeUrl: "data:image/jpeg;base64,AAAA",
      horoscopeFileName: "manoj_jathagam.jpg",
      rasiChart: sampleRasiChart,
      navamsamChart: sampleNavamsamChart,
    };

    it("should create profile with PENDING status, hasHoroscope=true, and masked phone", async () => {
      prismaMock.matrimonyProfile.create.mockResolvedValue(mockPendingProfile);

      const result = await service.create(createDto);

      expect(prismaMock.matrimonyProfile.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            hasHoroscope: true,
            status: MatrimonyStatus.PENDING,
          }),
        }),
      );
      expect(result.isPhoneVisible).toBe(false);
      expect(result.contactPhone).toBe("98653*****");
    });

    it("should normalize empty strings and blank charts to null / JsonNull", async () => {
      prismaMock.matrimonyProfile.create.mockResolvedValue(
        mockPendingWithoutHoroscope,
      );

      await service.create({
        ...createDto,
        dob: "   ",
        birthTime: "",
        income: "",
        city: undefined,
        horoscopeDate: "   ",
        horoscopeUrl: "   ",
        rasiChart: Array(12).fill("   "),
        navamsamChart: undefined,
      });

      expect(prismaMock.matrimonyProfile.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dob: null,
            horoscopeUrl: null,
            hasHoroscope: false,
            rasiChart: Prisma.JsonNull,
            navamsamChart: Prisma.JsonNull,
          }),
        }),
      );
    });

    it("should reject chart arrays that do not have exactly 12 houses", async () => {
      await expect(
        service.create({
          ...createDto,
          rasiChart: ["சனி", "குரு"],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe("findAll", () => {
    it("should force APPROVED status for unauthenticated public callers even if includeAll=true is passed", async () => {
      const { horoscopeUrl: _omit, ...listRow } = mockApprovedProfile;
      void _omit;
      prismaMock.matrimonyProfile.findMany.mockResolvedValue([listRow]);
      prismaMock.matrimonyProfile.count.mockResolvedValue(1);

      const result = await service.findAll(
        {
          includeAll: true,
          status: MatrimonyStatus.PENDING,
          page: 1,
          limit: 10,
        },
        false,
      );

      expect(result.items).toHaveLength(1);
      expect(result.items[0].horoscopeUrl).toBeNull();
      expect(result.items[0].hasHoroscope).toBe(true);
      expect(result.items[0].isPhoneVisible).toBe(true);
      expect(prismaMock.matrimonyProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: MatrimonyStatus.APPROVED,
          }),
          select: expect.objectContaining({
            hasHoroscope: true,
          }),
        }),
      );
    });

    it("should support includeAll=true for authenticated admin callers", async () => {
      prismaMock.matrimonyProfile.findMany.mockResolvedValue([
        mockPendingProfile,
        mockApprovedProfile,
      ]);
      prismaMock.matrimonyProfile.count.mockResolvedValue(2);

      const result = await service.findAll(
        { includeAll: true, limit: 50 },
        true,
      );

      expect(prismaMock.matrimonyProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
        }),
      );
      expect(result.items[0].contactPhone).toBe("98653*****");
      expect(result.items[1].contactPhone).toBe("9865341289");
    });

    it("should allow admins to filter by PENDING status, gender, kulam, district, and search", async () => {
      prismaMock.matrimonyProfile.findMany.mockResolvedValue([
        mockPendingProfile,
      ]);
      prismaMock.matrimonyProfile.count.mockResolvedValue(1);

      await service.findAll(
        {
          status: MatrimonyStatus.PENDING,
          gender: Gender.MALE,
          kulam: "வேப்பங்குளம்",
          district: "கோயம்புத்தூர்",
          search: "Manoj",
        },
        true,
      );

      expect(prismaMock.matrimonyProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: MatrimonyStatus.PENDING,
            gender: Gender.MALE,
            kulam: expect.objectContaining({ contains: "வேப்பங்குளம்" }),
            district: expect.objectContaining({ contains: "கோயம்புத்தூர்" }),
            OR: expect.any(Array),
          }),
        }),
      );
    });
  });

  describe("findById and findByProfileId", () => {
    it("should return serialized profile if found by id", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(
        mockPendingProfile,
      );

      await expect(service.findById("clmatpending01")).rejects.toThrow(
        NotFoundException,
      );

      const result = await service.findById("clmatpending01", true, true);
      expect(result.contactPhone).toBe("98653*****");
      expect(result.isPhoneVisible).toBe(false);
    });

    it("should throw NotFoundException if profile id not found", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(null);

      await expect(service.findById("not-found")).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should lookup profile case-insensitively by profileId", async () => {
      prismaMock.matrimonyProfile.findFirst.mockResolvedValue(
        mockApprovedProfile,
      );

      const result = await service.findByProfileId(" kmp-m-101001 ");
      expect(result.profileId).toBe("KMP-M-101001");
      expect(result.contactPhone).toBe("9865341289");
    });
  });

  describe("updateHoroscope", () => {
    it("should reject unauthenticated caller without matching registered contactPhone", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(
        mockPendingWithoutHoroscope,
      );

      await expect(
        service.updateHoroscope(
          mockPendingWithoutHoroscope.id,
          {
            horoscopeUrl: "data:image/jpeg;base64,BBBB",
            contactPhone: "9999999999",
          },
          false,
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(prismaMock.matrimonyProfile.update).not.toHaveBeenCalled();
    });

    it("should upload horoscope when owner provides matching contactPhone", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(null);
      prismaMock.matrimonyProfile.findFirst.mockResolvedValue(
        mockPendingWithoutHoroscope,
      );
      prismaMock.matrimonyProfile.update.mockResolvedValue({
        ...mockPendingProfile,
        horoscopeDate: "15.12.2025",
      });

      const result = await service.updateHoroscope(
        "KMP-M-106001",
        {
          contactPhone: "9865341289",
          horoscopeUrl: "data:image/jpeg;base64,BBBB",
          horoscopeFileName: "horoscope.jpg",
          horoscopeDate: "15.12.2025",
          rasiChart: sampleRasiChart,
          navamsamChart: sampleNavamsamChart,
        },
        false,
      );

      expect(prismaMock.matrimonyProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockPendingWithoutHoroscope.id },
          data: expect.objectContaining({
            horoscopeUrl: "data:image/jpeg;base64,BBBB",
            hasHoroscope: true,
          }),
        }),
      );
      expect(result.hasHoroscope).toBe(true);
    });

    it("should allow admin to reset REJECTED profile back to PENDING without contactPhone", async () => {
      const rejectedProfile = {
        ...mockPendingWithoutHoroscope,
        status: MatrimonyStatus.REJECTED,
      };
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(rejectedProfile);
      prismaMock.matrimonyProfile.update.mockResolvedValue(mockPendingProfile);

      await service.updateHoroscope(
        rejectedProfile.id,
        {
          horoscopeUrl: "data:application/pdf;base64,JVBERi0=",
        },
        true,
      );

      expect(prismaMock.matrimonyProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: MatrimonyStatus.PENDING,
            approvedAt: null,
            hasHoroscope: true,
          }),
        }),
      );
    });
  });

  describe("updateStatus & remove", () => {
    it("should block approval when horoscope has not been uploaded", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(
        mockPendingWithoutHoroscope,
      );

      await expect(
        service.updateStatus(
          mockPendingWithoutHoroscope.id,
          MatrimonyStatus.APPROVED,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.matrimonyProfile.update).not.toHaveBeenCalled();
    });

    it("should approve profile with uploaded horoscope and unlock full contactPhone", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(
        mockPendingProfile,
      );
      prismaMock.matrimonyProfile.update.mockResolvedValue(mockApprovedProfile);

      const result = await service.updateStatus(
        mockPendingProfile.id,
        MatrimonyStatus.APPROVED,
      );

      expect(result.isPhoneVisible).toBe(true);
      expect(result.contactPhone).toBe("9865341289");
    });

    it("should delete an existing profile", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(
        mockPendingProfile,
      );
      prismaMock.matrimonyProfile.delete.mockResolvedValue(mockPendingProfile);

      const res = await service.remove(mockPendingProfile.id);
      expect(res).toEqual({ deleted: true, id: mockPendingProfile.id });
    });
  });
});
