import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateAdDto } from "./dto/create-ad.dto";
import { UpdateAdDto } from "./dto/update-ad.dto";
import { AdvertisementStatus } from "src/prisma/generated/enums";
import { validateMediaUrl } from "src/common/utils/media-url.util";

@Injectable()
export class AdsService {
  private readonly logger = new Logger(AdsService.name);

  constructor(private readonly prisma: PrismaService) {}

  private normalizeWebsiteUrl(url: string | null | undefined): string | null {
    const trimmed = url?.trim();
    if (!trimmed) {
      return null;
    }
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new BadRequestException(
          "Website URL must use http:// or https://",
        );
      }
      return parsed.toString();
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException("Website URL must be a valid URL");
    }
  }

  private normalizePhotos(photos: string[] | undefined): string[] {
    if (!photos || photos.length === 0) {
      return [];
    }
    const validated: string[] = [];
    for (const raw of photos) {
      const checked = validateMediaUrl(raw, "photos", { allowPdf: false });
      if (checked) {
        validated.push(checked);
      }
    }
    return validated;
  }

  async findAllPublic() {
    return this.prisma.shopAdvertisement.findMany({
      where: { status: AdvertisementStatus.ACTIVE },
      orderBy: { createdAt: "desc" },
    });
  }

  async findAllAdmin() {
    return this.prisma.shopAdvertisement.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(id: string) {
    const ad = await this.prisma.shopAdvertisement.findUnique({
      where: { id },
    });
    if (!ad) {
      throw new NotFoundException(`Advertisement ${id} not found`);
    }
    return ad;
  }

  async create(dto: CreateAdDto) {
    const photos = this.normalizePhotos(dto.photos);
    const websiteUrl = this.normalizeWebsiteUrl(dto.websiteUrl);

    const created = await this.prisma.shopAdvertisement.create({
      data: {
        shopName: dto.shopName.trim(),
        businessType: dto.businessType.trim(),
        businessDescription: dto.businessDescription.trim(),
        shopLocation: dto.shopLocation.trim(),
        shopAddress: dto.shopAddress.trim(),
        mobileNumber: dto.mobileNumber.trim(),
        websiteUrl,
        photos,
        status: dto.status ?? AdvertisementStatus.ACTIVE,
      },
    });

    this.logger.log(
      `Created shop advertisement: ${created.shopName} (${created.id})`,
    );
    return created;
  }

  async update(id: string, dto: UpdateAdDto) {
    await this.findById(id);

    const data: {
      shopName?: string;
      businessType?: string;
      businessDescription?: string;
      shopLocation?: string;
      shopAddress?: string;
      mobileNumber?: string;
      websiteUrl?: string | null;
      photos?: string[];
      status?: AdvertisementStatus;
    } = {};

    if (dto.shopName !== undefined) {
      data.shopName = dto.shopName.trim();
    }
    if (dto.businessType !== undefined) {
      data.businessType = dto.businessType.trim();
    }
    if (dto.businessDescription !== undefined) {
      data.businessDescription = dto.businessDescription.trim();
    }
    if (dto.shopLocation !== undefined) {
      data.shopLocation = dto.shopLocation.trim();
    }
    if (dto.shopAddress !== undefined) {
      data.shopAddress = dto.shopAddress.trim();
    }
    if (dto.mobileNumber !== undefined) {
      data.mobileNumber = dto.mobileNumber.trim();
    }
    if (dto.websiteUrl !== undefined) {
      data.websiteUrl = this.normalizeWebsiteUrl(dto.websiteUrl);
    }
    if (dto.photos !== undefined) {
      data.photos = this.normalizePhotos(dto.photos);
    }
    if (dto.status !== undefined) {
      data.status = dto.status;
    }

    const updated = await this.prisma.shopAdvertisement.update({
      where: { id },
      data,
    });

    this.logger.log(
      `Updated shop advertisement: ${updated.shopName} (${updated.id})`,
    );
    return updated;
  }

  async remove(id: string) {
    await this.findById(id);
    await this.prisma.shopAdvertisement.delete({ where: { id } });
    this.logger.log(`Deleted shop advertisement: ${id}`);
    return { deleted: true, id };
  }
}
