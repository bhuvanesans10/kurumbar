import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateGalleryPhotoDto } from "./dto/create-gallery-photo.dto";
import { UpdateGalleryPhotoDto } from "./dto/update-gallery-photo.dto";

@Injectable()
export class GalleryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllPublic() {
    return this.prisma.galleryPhoto.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  }

  async findAllAdmin() {
    return this.prisma.galleryPhoto.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  }

  async create(dto: CreateGalleryPhotoDto) {
    return this.prisma.galleryPhoto.create({
      data: {
        titleTa: dto.titleTa.trim(),
        titleEn: dto.titleEn?.trim() || null,
        category: dto.category?.trim() || "HERITAGE",
        imageUrl: dto.imageUrl.trim(),
        sortOrder: dto.sortOrder ?? 0,
        isPublished: dto.isPublished ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateGalleryPhotoDto) {
    const existing = await this.prisma.galleryPhoto.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Gallery photo "${id}" was not found.`);
    }
    return this.prisma.galleryPhoto.update({
      where: { id },
      data: {
        ...(dto.titleTa !== undefined ? { titleTa: dto.titleTa.trim() } : {}),
        ...(dto.titleEn !== undefined
          ? { titleEn: dto.titleEn.trim() || null }
          : {}),
        ...(dto.category !== undefined
          ? { category: dto.category.trim() || "HERITAGE" }
          : {}),
        ...(dto.imageUrl !== undefined
          ? { imageUrl: dto.imageUrl.trim() }
          : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.isPublished !== undefined
          ? { isPublished: dto.isPublished }
          : {}),
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.galleryPhoto.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Gallery photo "${id}" was not found.`);
    }
    await this.prisma.galleryPhoto.delete({ where: { id } });
    return { deleted: true, id };
  }
}
