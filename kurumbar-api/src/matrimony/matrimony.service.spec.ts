import { Test, TestingModule } from "@nestjs/testing";
import { MatrimonyService } from "./matrimony.service";
import { PrismaService } from "src/prisma/prisma.service";
import { BadRequestException, NotFoundException } from "@nestjs/common";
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
    profileId: "KMP-M-101",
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
    profileId: "KMP-M-105",
    status: MatrimonyStatus.PENDING,
    approvedAt: null,
  };

  const mockPendingWithoutHoroscope = {
    ...mockPendingProfile,
    id: "clmatnohoro01",
    profileId: "KMP-M-106",
    horoscopeUrl: null,
    horoscopeFileName: null,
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
    it("should format profile ID with gender code", () => {
      expect(service.generateProfileId(Gender.MALE)).toMatch(/^KMP-M-\d{4}$/);
      expect(service.generateProfileId(Gender.FEMALE)).toMatch(/^KMP-F-\d{4}$/);
      expect(service.generateProfileId(Gender.OTHER)).toMatch(/^KMP-O-\d{4}$/);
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

    it("should reject dangerous or invalid URL schemes", () => {
      expect(() =>
        service.validateMediaUrl("javascript:alert(1)", "horoscopeUrl"),
      ).toThrow(BadRequestException);
      expect(() =>
        service.validateMediaUrl(
          "data:text/html;base64,PHNjcmlwdD4=",
          "horoscopeUrl",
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
    it("should reveal full contactPhone only when APPROVED and horoscopeUrl is present", () => {
      const serialized = service.serializeProfile(mockApprovedProfile);
      expect(serialized.isPhoneVisible).toBe(true);
      expect(serialized.hasHoroscope).toBe(true);
      expect(serialized.contactPhone).toBe("9865341289");
      expect(serialized.maskedPhone).toBe("98653*****");
      expect(serialized.rasiChart).toEqual(sampleRasiChart);
      expect(serialized.navamsamChart).toEqual(sampleNavamsamChart);
    });

    it("should mask contactPhone when status is PENDING even if horoscope is uploaded", () => {
      const serialized = service.serializeProfile(mockPendingProfile);
      expect(serialized.isPhoneVisible).toBe(false);
      expect(serialized.hasHoroscope).toBe(true);
      expect(serialized.contactPhone).toBe("98653*****");
      expect(serialized.contactPhone).not.toContain("41289");
    });

    it("should mask contactPhone when status is APPROVED but horoscopeUrl is missing", () => {
      const serialized = service.serializeProfile({
        ...mockApprovedProfile,
        horoscopeUrl: null,
      });
      expect(serialized.isPhoneVisible).toBe(false);
      expect(serialized.hasHoroscope).toBe(false);
      expect(serialized.contactPhone).toBe("98653*****");
    });

    it("should mask contactPhone when status is REJECTED or MARRIED", () => {
      const rejected = service.serializeProfile({
        ...mockApprovedProfile,
        status: MatrimonyStatus.REJECTED,
      });
      expect(rejected.isPhoneVisible).toBe(false);
      expect(rejected.contactPhone).toBe("98653*****");

      const married = service.serializeProfile({
        ...mockApprovedProfile,
        status: MatrimonyStatus.MARRIED,
      });
      expect(married.isPhoneVisible).toBe(false);
      expect(married.contactPhone).toBe("98653*****");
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

    it("should create profile with PENDING status and return masked contactPhone", async () => {
      prismaMock.matrimonyProfile.create.mockResolvedValue(mockPendingProfile);

      const result = await service.create(createDto);

      expect(prismaMock.matrimonyProfile.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            nameTa: "Dr. மனோஜ் V",
            birthTime: "01:35 AM",
            horoscopeDate: "12.10.2025",
            horoscopeUrl: "data:image/jpeg;base64,AAAA",
            rasiChart: sampleRasiChart,
            navamsamChart: sampleNavamsamChart,
            status: MatrimonyStatus.PENDING,
          }),
        }),
      );
      expect(result.isPhoneVisible).toBe(false);
      expect(result.contactPhone).toBe("98653*****");
      expect(result.hasHoroscope).toBe(true);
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
            birthTime: null,
            income: null,
            city: null,
            horoscopeDate: null,
            horoscopeUrl: null,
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
    it("should return paginated approved profiles by default with serialized phone flags", async () => {
      prismaMock.matrimonyProfile.findMany.mockResolvedValue([
        mockApprovedProfile,
      ]);
      prismaMock.matrimonyProfile.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].contactPhone).toBe("9865341289");
      expect(result.items[0].isPhoneVisible).toBe(true);
      expect(prismaMock.matrimonyProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: MatrimonyStatus.APPROVED,
          }),
        }),
      );
    });

    it("should support includeAll=true for admin listing without forcing status filter", async () => {
      prismaMock.matrimonyProfile.findMany.mockResolvedValue([
        mockPendingProfile,
        mockApprovedProfile,
      ]);
      prismaMock.matrimonyProfile.count.mockResolvedValue(2);

      const result = await service.findAll({ includeAll: true, limit: 50 });

      expect(prismaMock.matrimonyProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
        }),
      );
      expect(result.items[0].contactPhone).toBe("98653*****");
      expect(result.items[0].isPhoneVisible).toBe(false);
      expect(result.items[1].contactPhone).toBe("9865341289");
      expect(result.items[1].isPhoneVisible).toBe(true);
    });

    it("should filter by gender, kulam, district, status, and search", async () => {
      prismaMock.matrimonyProfile.findMany.mockResolvedValue([
        mockPendingProfile,
      ]);
      prismaMock.matrimonyProfile.count.mockResolvedValue(1);

      await service.findAll({
        status: MatrimonyStatus.PENDING,
        gender: Gender.MALE,
        kulam: "வேப்பங்குளம்",
        district: "கோயம்புத்தூர்",
        search: "Manoj",
      });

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

      const result = await service.findById("clmatpending01");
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

      const result = await service.findByProfileId(" kmp-m-101 ");
      expect(result.profileId).toBe("KMP-M-101");
      expect(result.contactPhone).toBe("9865341289");
      expect(prismaMock.matrimonyProfile.findFirst).toHaveBeenCalledWith({
        where: {
          profileId: {
            equals: "kmp-m-101",
            mode: "insensitive",
          },
        },
      });
    });

    it("should throw NotFoundException if profileId not found", async () => {
      prismaMock.matrimonyProfile.findFirst.mockResolvedValue(null);

      await expect(service.findByProfileId("INVALID")).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("updateHoroscope", () => {
    it("should upload horoscope and chart details for a pending profile", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(null);
      prismaMock.matrimonyProfile.findFirst.mockResolvedValue(
        mockPendingWithoutHoroscope,
      );
      prismaMock.matrimonyProfile.update.mockResolvedValue({
        ...mockPendingProfile,
        horoscopeDate: "15.12.2025",
      });

      const result = await service.updateHoroscope("KMP-M-106", {
        horoscopeUrl: "data:image/jpeg;base64,BBBB",
        horoscopeFileName: "horoscope.jpg",
        horoscopeDate: "15.12.2025",
        raasi: "சிம்மம்",
        nakshatram: "பூரம்",
        lagnam: "சிம்மம்",
        dosham: "இல்லை",
        rasiChart: sampleRasiChart,
        navamsamChart: sampleNavamsamChart,
      });

      expect(prismaMock.matrimonyProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockPendingWithoutHoroscope.id },
          data: expect.objectContaining({
            horoscopeUrl: "data:image/jpeg;base64,BBBB",
            horoscopeFileName: "horoscope.jpg",
            horoscopeDate: "15.12.2025",
            rasiChart: sampleRasiChart,
            navamsamChart: sampleNavamsamChart,
          }),
        }),
      );
      expect(result.hasHoroscope).toBe(true);
      expect(result.isPhoneVisible).toBe(false);
    });

    it("should reset REJECTED profile back to PENDING when fresh horoscope is uploaded", async () => {
      const rejectedProfile = {
        ...mockPendingWithoutHoroscope,
        status: MatrimonyStatus.REJECTED,
      };
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(rejectedProfile);
      prismaMock.matrimonyProfile.update.mockResolvedValue(mockPendingProfile);

      await service.updateHoroscope(rejectedProfile.id, {
        horoscopeUrl: "data:application/pdf;base64,JVBERi0=",
      });

      expect(prismaMock.matrimonyProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: MatrimonyStatus.PENDING,
            approvedAt: null,
          }),
        }),
      );
    });

    it("should reject empty horoscope URL", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(
        mockPendingWithoutHoroscope,
      );

      await expect(
        service.updateHoroscope(mockPendingWithoutHoroscope.id, {
          horoscopeUrl: "   ",
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe("updateStatus", () => {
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

      expect(prismaMock.matrimonyProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockPendingProfile.id },
          data: expect.objectContaining({
            status: MatrimonyStatus.APPROVED,
            approvedAt: expect.any(Date),
          }),
        }),
      );
      expect(result.isPhoneVisible).toBe(true);
      expect(result.contactPhone).toBe("9865341289");
    });

    it("should clear approvedAt and re-mask phone when status changes away from APPROVED", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(
        mockApprovedProfile,
      );
      prismaMock.matrimonyProfile.update.mockResolvedValue({
        ...mockApprovedProfile,
        status: MatrimonyStatus.MARRIED,
        approvedAt: null,
      });

      const result = await service.updateStatus(
        mockApprovedProfile.id,
        MatrimonyStatus.MARRIED,
      );

      expect(prismaMock.matrimonyProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            status: MatrimonyStatus.MARRIED,
            approvedAt: null,
          },
        }),
      );
      expect(result.isPhoneVisible).toBe(false);
      expect(result.contactPhone).toBe("98653*****");
    });

    it("should throw NotFoundException if profile to update does not exist", async () => {
      prismaMock.matrimonyProfile.findUnique.mockResolvedValue(null);
      prismaMock.matrimonyProfile.findFirst.mockResolvedValue(null);

      await expect(
        service.updateStatus("unknown-id", MatrimonyStatus.APPROVED),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
