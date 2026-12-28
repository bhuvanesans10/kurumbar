import { Controller, Get, Module } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Roles } from "src/decorators/roles.decorator";
import { PrismaModule } from "src/prisma/prisma.module";
import { PrismaService } from "src/prisma/prisma.service";
import {
  AdvertisementStatus,
  EnquiryStatus,
  JobStatus,
  MatrimonyStatus,
  MemberStatus,
  ProductStatus,
} from "src/prisma/generated/enums";

@ApiTags("Admin Stats")
@Controller("stats")
export class StatsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Fetch live platform KPI counts (Admin only)" })
  async getDashboardStats() {
    const [
      totalMembers,
      pendingMembers,
      approvedMembers,
      totalMatrimony,
      pendingMatrimony,
      activeMarketProducts,
      activeJobs,
      publishedNews,
      newEnquiries,
      activeShopAds,
    ] = await Promise.all([
      this.prisma.member.count(),
      this.prisma.member.count({ where: { status: MemberStatus.PENDING } }),
      this.prisma.member.count({ where: { status: MemberStatus.APPROVED } }),
      this.prisma.matrimonyProfile.count(),
      this.prisma.matrimonyProfile.count({
        where: { status: MatrimonyStatus.PENDING },
      }),
      this.prisma.marketProduct.count({
        where: { status: ProductStatus.ACTIVE },
      }),
      this.prisma.jobPosting.count({ where: { status: JobStatus.ACTIVE } }),
      this.prisma.newsArticle.count({ where: { isPublished: true } }),
      this.prisma.contactEnquiry.count({
        where: { status: EnquiryStatus.NEW },
      }),
      this.prisma.shopAdvertisement.count({
        where: { status: AdvertisementStatus.ACTIVE },
      }),
    ]);

    return {
      totalMembers,
      pendingMembers,
      approvedMembers,
      totalMatrimony,
      pendingMatrimony,
      activeMarketProducts,
      activeJobs,
      publishedNews,
      newEnquiries,
      activeShopAds,
    };
  }
}

@Module({
  imports: [PrismaModule],
  controllers: [StatsController],
})
export class StatsModule {}
