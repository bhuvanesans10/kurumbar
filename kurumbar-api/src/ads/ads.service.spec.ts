import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { AdsService } from "./ads.service";
import { PrismaService } from "src/prisma/prisma.service";
import { AdvertisementStatus } from "src/prisma/generated/enums";

describe("AdsService", () => {
  let service: AdsService;
  let prismaMock: {
    shopAdvertisement: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaMock = {
      shopAdvertisement: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [AdsService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    service = module.get<AdsService>(AdsService);
  });

  it("creates an advertisement with normalized fields and optional website", async () => {
    prismaMock.shopAdvertisement.create.mockResolvedValue({
      id: "ad_1",
      shopName: "Sri Murugan Silks",
      businessType: "Textiles & Sarees",
      businessDescription: "Traditional silk sarees and wedding collections.",
      shopLocation: "Coimbatore",
      shopAddress: "42 Cross Cut Road, Gandhipuram, Coimbatore",
      mobileNumber: "9876543210",
      websiteUrl: "https://srimurugansilks.in/",
      photos: ["data:image/png;base64,iVBORw0KGgo="],
      status: AdvertisementStatus.ACTIVE,
    });

    const result = await service.create({
      shopName: "  Sri Murugan Silks  ",
      businessType: "Textiles & Sarees",
      businessDescription: "Traditional silk sarees and wedding collections.",
      shopLocation: "Coimbatore",
      shopAddress: "42 Cross Cut Road, Gandhipuram, Coimbatore",
      mobileNumber: "9876543210",
      websiteUrl: "srimurugansilks.in",
      photos: ["data:image/png;base64,iVBORw0KGgo="],
    });

    expect(prismaMock.shopAdvertisement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        shopName: "Sri Murugan Silks",
        websiteUrl: "https://srimurugansilks.in/",
        photos: ["data:image/png;base64,iVBORw0KGgo="],
        status: AdvertisementStatus.ACTIVE,
      }),
    });
    expect(result.id).toBe("ad_1");
  });

  it("creates an advertisement without websiteUrl when omitted", async () => {
    prismaMock.shopAdvertisement.create.mockResolvedValue({
      id: "ad_2",
      websiteUrl: null,
    });

    await service.create({
      shopName: "Kovai Dairy Farm",
      businessType: "Dairy & Ghee",
      businessDescription: "Pure farm fresh A2 milk and ghee.",
      shopLocation: "Erode",
      shopAddress: "12 Perundurai Road, Erode",
      mobileNumber: "9876543211",
      websiteUrl: "   ",
    });

    expect(prismaMock.shopAdvertisement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        websiteUrl: null,
        photos: [],
      }),
    });
  });

  it("rejects invalid photo URLs", async () => {
    await expect(
      service.create({
        shopName: "Bad Photo Shop",
        businessType: "Retail",
        businessDescription: "Testing invalid photo payload.",
        shopLocation: "Chennai",
        shopAddress: "10 Anna Salai, Chennai",
        mobileNumber: "9876543212",
        photos: ["//evil.example/img.png"],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it("lists only active ads for public endpoint", async () => {
    prismaMock.shopAdvertisement.findMany.mockResolvedValue([]);
    await service.findAllPublic();
    expect(prismaMock.shopAdvertisement.findMany).toHaveBeenCalledWith({
      where: { status: AdvertisementStatus.ACTIVE },
      orderBy: { createdAt: "desc" },
    });
  });

  it("throws NotFoundException when updating non-existent ad", async () => {
    prismaMock.shopAdvertisement.findUnique.mockResolvedValue(null);
    await expect(
      service.update("missing_id", { shopName: "Updated" }),
    ).rejects.toThrow(NotFoundException);
  });

  it("deletes an existing advertisement", async () => {
    prismaMock.shopAdvertisement.findUnique.mockResolvedValue({ id: "ad_1" });
    prismaMock.shopAdvertisement.delete.mockResolvedValue({ id: "ad_1" });

    const res = await service.remove("ad_1");
    expect(res).toEqual({ deleted: true, id: "ad_1" });
  });
});
