import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { QueryMarketDto } from "./dto/query-market.dto";
import { ProductStatus } from "src/prisma/generated/enums";
import { Prisma } from "src/prisma/generated/client";
import { validateMediaUrl } from "src/common/utils/media-url.util";

@Injectable()
export class MarketService {
  private readonly logger = new Logger(MarketService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProductDto) {
    const imageUrl = validateMediaUrl(dto.imageUrl, "imageUrl", {
      allowPdf: false,
    });

    const product = await this.prisma.marketProduct.create({
      data: {
        titleTa: dto.titleTa.trim(),
        titleEn: dto.titleEn.trim(),
        category: dto.category,
        price: dto.price,
        unit: dto.unit?.trim() || null,
        sellerName: dto.sellerName.trim(),
        sellerPhone: dto.sellerPhone.trim(),
        sellerDistrict: dto.sellerDistrict.trim(),
        location: dto.location?.trim() || null,
        descriptionTa: dto.descriptionTa?.trim() || null,
        descriptionEn: dto.descriptionEn?.trim() || null,
        imageUrl,
        isVerified: false,
        status: ProductStatus.ACTIVE,
      },
    });

    this.logger.log(
      `Created market product: ${product.titleEn} (${product.id})`,
    );
    return product;
  }

  async findAll(query: QueryMarketDto, isAdmin: boolean = false) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit =
      query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.MarketProductWhereInput = {};

    if (isAdmin && query.includeAll && !query.status) {
      // Admin browsing all statuses
    } else if (query.status) {
      where.status = query.status;
    } else {
      where.status = ProductStatus.ACTIVE;
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.district && query.district.trim() !== "ALL") {
      where.sellerDistrict = {
        contains: query.district.trim(),
        mode: "insensitive",
      };
    }

    if (query.search && query.search.trim()) {
      const search = query.search.trim();
      where.OR = [
        { titleTa: { contains: search, mode: "insensitive" } },
        { titleEn: { contains: search, mode: "insensitive" } },
        { sellerName: { contains: search, mode: "insensitive" } },
        { descriptionTa: { contains: search, mode: "insensitive" } },
        { descriptionEn: { contains: search, mode: "insensitive" } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.marketProduct.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.marketProduct.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string, isAdmin: boolean = false) {
    const product = await this.prisma.marketProduct.findUnique({
      where: { id },
    });

    if (!product || (!isAdmin && product.status !== ProductStatus.ACTIVE)) {
      throw new NotFoundException(
        `Market product with ID "${id}" was not found.`,
      );
    }

    return product;
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findById(id);
    const data = Object.fromEntries(
      Object.entries(dto).filter(([, v]) => v !== undefined),
    );
    return this.prisma.marketProduct.update({
      where: { id },
      data,
    });
  }

  async updateStatus(id: string, status: ProductStatus) {
    await this.findById(id);

    const updated = await this.prisma.marketProduct.update({
      where: { id },
      data: {
        status,
        isVerified: status === ProductStatus.ACTIVE ? true : undefined,
      },
    });

    this.logger.log(`Updated product ${id} status to ${status}`);
    return updated;
  }

  async remove(id: string) {
    await this.findById(id);
    await this.prisma.marketProduct.delete({ where: { id } });
    this.logger.log(`Deleted market product ${id}`);
    return { deleted: true, id };
  }
}
