import { Test, TestingModule } from "@nestjs/testing";
import { MarketService } from "./market.service";
import { PrismaService } from "src/prisma/prisma.service";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { ProductCategory, ProductStatus } from "src/prisma/generated/enums";
import { CreateProductDto } from "./dto/create-product.dto";

describe("MarketService", () => {
  let service: MarketService;
  let prismaMock: {
    marketProduct: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let module: TestingModule;

  const mockProduct = {
    id: "clprod123456789",
    titleTa: "நாட்டு குறும்பை செம்மறியாடுகள்",
    titleEn: "Pure Breed Kurumbai Sheep",
    category: ProductCategory.LIVESTOCK,
    price: 8500,
    unit: "ஒரு ஆடு",
    sellerName: "எஸ். மாரிமுத்து",
    sellerPhone: "9443212345",
    sellerDistrict: "ஈரோடு (Erode)",
    location: "அந்தியூர்",
    descriptionTa: "மேய்ச்சல் முறையில் வளர்க்கப்பட்ட ஆடுகள்",
    descriptionEn: "Naturally grazed healthy sheep",
    imageUrl: "https://example.com/sheep.jpg",
    isVerified: false,
    status: ProductStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prismaMock = {
      marketProduct: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    module = await Test.createTestingModule({
      providers: [
        MarketService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<MarketService>(MarketService);
  });

  afterEach(async () => {
    if (module) {
      await module.close();
    }
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("create", () => {
    const createDto: CreateProductDto = {
      titleTa: "நாட்டு குறும்பை செம்மறியாடுகள்",
      titleEn: "Pure Breed Kurumbai Sheep",
      category: ProductCategory.LIVESTOCK,
      price: 8500,
      sellerName: "எஸ். மாரிமுத்து",
      sellerPhone: "9443212345",
      sellerDistrict: "Erode",
    };

    it("should create product with isVerified=false by default (prevents mass-assignment)", async () => {
      prismaMock.marketProduct.create.mockResolvedValue(mockProduct);

      const result = await service.create(createDto);

      expect(prismaMock.marketProduct.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            titleEn: "Pure Breed Kurumbai Sheep",
            price: 8500,
            isVerified: false,
            status: ProductStatus.ACTIVE,
          }),
        }),
      );
      expect(result).toEqual(mockProduct);
    });

    it("should reject dangerous imageUrl values", async () => {
      await expect(
        service.create({ ...createDto, imageUrl: "javascript:alert(1)" }),
      ).rejects.toThrow(BadRequestException);
    });

    it("should normalize empty strings to null", async () => {
      prismaMock.marketProduct.create.mockResolvedValue(mockProduct);

      await service.create({
        ...createDto,
        unit: "   ",
        location: "",
      });

      expect(prismaMock.marketProduct.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            unit: null,
            location: null,
          }),
        }),
      );
    });
  });

  describe("findAll", () => {
    it("should return paginated active products by default", async () => {
      prismaMock.marketProduct.findMany.mockResolvedValue([mockProduct]);
      prismaMock.marketProduct.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 }, false);

      expect(result.items).toHaveLength(1);
      expect(prismaMock.marketProduct.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: ProductStatus.ACTIVE,
          }),
        }),
      );
    });

    it("should allow admins to query all statuses with includeAll=true", async () => {
      prismaMock.marketProduct.findMany.mockResolvedValue([mockProduct]);
      prismaMock.marketProduct.count.mockResolvedValue(1);

      await service.findAll({ includeAll: true }, true);

      expect(prismaMock.marketProduct.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
        }),
      );
    });
  });

  describe("findById, updateStatus, remove", () => {
    it("should mark product verified when admin approves ACTIVE status", async () => {
      prismaMock.marketProduct.findUnique.mockResolvedValue(mockProduct);
      prismaMock.marketProduct.update.mockResolvedValue({
        ...mockProduct,
        isVerified: true,
        status: ProductStatus.ACTIVE,
      });

      const result = await service.updateStatus(
        "clprod123456789",
        ProductStatus.ACTIVE,
      );
      expect(result.isVerified).toBe(true);
    });

    it("should delete an existing product", async () => {
      prismaMock.marketProduct.findUnique.mockResolvedValue(mockProduct);
      prismaMock.marketProduct.delete.mockResolvedValue(mockProduct);

      const result = await service.remove("clprod123456789");
      expect(result).toEqual({ deleted: true, id: "clprod123456789" });
    });

    it("should throw NotFoundException if product not found", async () => {
      prismaMock.marketProduct.findUnique.mockResolvedValue(null);

      await expect(service.findById("unknown-id")).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
