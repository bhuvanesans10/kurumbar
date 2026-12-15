import { Test, TestingModule } from "@nestjs/testing";
import { NewsService } from "./news.service";
import { PrismaService } from "src/prisma/prisma.service";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { NewsCategory } from "src/prisma/generated/enums";
import { CreateNewsDto } from "./dto/create-news.dto";

describe("NewsService", () => {
  let service: NewsService;
  let prismaMock: {
    newsArticle: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let module: TestingModule;

  const mockArticle = {
    id: "clnews123456789",
    titleTa: "ஸ்ரீ பீரேஸ்வர சுவாமி மகா கும்பாபிஷேக விழா",
    titleEn: "Sri Beereswarar Maha Kumbabishekam",
    category: NewsCategory.FESTIVAL,
    summaryTa: "நமது சமூக குலதெய்வ திருத்தலத்தில் கும்பாபிஷேக திருவிழா",
    summaryEn: "Grand temple festival invitation",
    content: "சேலம் மாவட்டம் மேச்சேரி அருள்மிகு ஸ்ரீ பீரேஸ்வர சுவாமி திருத்தலம்",
    imageUrl: "https://example.com/temple.jpg",
    eventDate: "12 மார்ச் 2026",
    eventLocation: "மேச்சேரி, சேலம்",
    isPublished: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prismaMock = {
      newsArticle: {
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
        NewsService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<NewsService>(NewsService);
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
    const createDto: CreateNewsDto = {
      titleTa: "ஸ்ரீ பீரேஸ்வர சுவாமி மகா கும்பாபிஷேக விழா",
      titleEn: "Sri Beereswarar Maha Kumbabishekam",
      category: NewsCategory.FESTIVAL,
      summaryTa: "நமது சமூக குலதெய்வ திருத்தலத்தில் கும்பாபிஷேக திருவிழா",
    };

    it("should create a news article successfully", async () => {
      prismaMock.newsArticle.create.mockResolvedValue(mockArticle);

      const result = await service.create(createDto);

      expect(prismaMock.newsArticle.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            titleTa: "ஸ்ரீ பீரேஸ்வர சுவாமி மகா கும்பாபிஷேக விழா",
            category: NewsCategory.FESTIVAL,
            isPublished: true,
          }),
        }),
      );
      expect(result).toEqual(mockArticle);
    });

    it("should reject dangerous imageUrl", async () => {
      await expect(
        service.create({ ...createDto, imageUrl: "javascript:alert(1)" }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe("findAll", () => {
    it("should enforce isPublished=true for public callers even if isPublished=false is passed", async () => {
      prismaMock.newsArticle.findMany.mockResolvedValue([mockArticle]);
      prismaMock.newsArticle.count.mockResolvedValue(1);

      await service.findAll({ isPublished: false, includeAll: true }, false);

      expect(prismaMock.newsArticle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isPublished: true,
          }),
        }),
      );
    });

    it("should allow admins to query unpublished drafts", async () => {
      prismaMock.newsArticle.findMany.mockResolvedValue([
        { ...mockArticle, isPublished: false },
      ]);
      prismaMock.newsArticle.count.mockResolvedValue(1);

      await service.findAll({ isPublished: false }, true);

      expect(prismaMock.newsArticle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isPublished: false,
          }),
        }),
      );
    });
  });

  describe("update & remove", () => {
    it("should update publish status and fields cleanly", async () => {
      prismaMock.newsArticle.findUnique.mockResolvedValue(mockArticle);
      prismaMock.newsArticle.update.mockResolvedValue({
        ...mockArticle,
        isPublished: false,
      });

      const updated = await service.update("clnews123456789", {
        isPublished: false,
      });
      expect(updated.isPublished).toBe(false);
    });

    it("should delete an existing article", async () => {
      prismaMock.newsArticle.findUnique.mockResolvedValue(mockArticle);
      prismaMock.newsArticle.delete.mockResolvedValue(mockArticle);

      const res = await service.remove("clnews123456789");
      expect(res).toEqual({ deleted: true, id: "clnews123456789" });
    });

    it("should throw NotFoundException if article not found", async () => {
      prismaMock.newsArticle.findUnique.mockResolvedValue(null);

      await expect(service.findById("unknown-id")).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
