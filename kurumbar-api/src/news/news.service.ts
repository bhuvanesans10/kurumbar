import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateNewsDto } from "./dto/create-news.dto";
import { UpdateNewsDto } from "./dto/update-news.dto";
import { QueryNewsDto } from "./dto/query-news.dto";
import { Prisma } from "src/prisma/generated/client";
import { validateMediaUrl } from "src/common/utils/media-url.util";

@Injectable()
export class NewsService {
  private readonly logger = new Logger(NewsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNewsDto) {
    const imageUrl = validateMediaUrl(dto.imageUrl, "imageUrl", {
      allowPdf: false,
    });

    const article = await this.prisma.newsArticle.create({
      data: {
        titleTa: dto.titleTa.trim(),
        titleEn: dto.titleEn?.trim() || null,
        category: dto.category,
        summaryTa: dto.summaryTa.trim(),
        summaryEn: dto.summaryEn?.trim() || null,
        content: dto.content?.trim() || null,
        imageUrl,
        eventDate: dto.eventDate?.trim() || null,
        eventLocation: dto.eventLocation?.trim() || null,
        isPublished: dto.isPublished ?? true,
      },
    });

    this.logger.log(`Created news article: ${article.titleTa} (${article.id})`);
    return article;
  }

  async findAll(query: QueryNewsDto, isAdmin: boolean = false) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit =
      query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NewsArticleWhereInput = {};

    if (isAdmin) {
      if (query.isPublished !== undefined) {
        where.isPublished = query.isPublished;
      } else if (!query.includeAll) {
        where.isPublished = true;
      }
    } else {
      where.isPublished = true;
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.search && query.search.trim()) {
      const search = query.search.trim();
      where.OR = [
        { titleTa: { contains: search, mode: "insensitive" } },
        { titleEn: { contains: search, mode: "insensitive" } },
        { summaryTa: { contains: search, mode: "insensitive" } },
        { summaryEn: { contains: search, mode: "insensitive" } },
        { eventLocation: { contains: search, mode: "insensitive" } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.newsArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.newsArticle.count({ where }),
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
    const article = await this.prisma.newsArticle.findUnique({
      where: { id },
    });

    if (!article) {
      throw new NotFoundException(
        `News article with ID "${id}" was not found.`,
      );
    }

    return article;
  }

  async update(id: string, dto: UpdateNewsDto) {
    await this.findById(id);

    const data: Prisma.NewsArticleUpdateInput = {};
    if (dto.titleTa !== undefined) data.titleTa = dto.titleTa.trim();
    if (dto.titleEn !== undefined) data.titleEn = dto.titleEn?.trim() || null;
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.summaryTa !== undefined) data.summaryTa = dto.summaryTa.trim();
    if (dto.summaryEn !== undefined)
      data.summaryEn = dto.summaryEn?.trim() || null;
    if (dto.content !== undefined) data.content = dto.content?.trim() || null;
    if (dto.imageUrl !== undefined) {
      data.imageUrl = validateMediaUrl(dto.imageUrl, "imageUrl", {
        allowPdf: false,
      });
    }
    if (dto.eventDate !== undefined)
      data.eventDate = dto.eventDate?.trim() || null;
    if (dto.eventLocation !== undefined)
      data.eventLocation = dto.eventLocation?.trim() || null;
    if (dto.isPublished !== undefined) data.isPublished = dto.isPublished;

    const updated = await this.prisma.newsArticle.update({
      where: { id },
      data,
    });
    this.logger.log(`Updated news article ${id}`);
    return updated;
  }

  async remove(id: string) {
    await this.findById(id);
    await this.prisma.newsArticle.delete({ where: { id } });
    this.logger.log(`Deleted news article ${id}`);
    return { deleted: true, id };
  }
}
