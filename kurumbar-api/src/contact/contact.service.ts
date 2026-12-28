import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateContactEnquiryDto } from "./dto/create-contact-enquiry.dto";
import { EnquiryStatus } from "src/prisma/generated/enums";
import { Prisma } from "src/prisma/generated/client";

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateContactEnquiryDto) {
    const enquiry = await this.prisma.contactEnquiry.create({
      data: {
        name: dto.name.trim(),
        mobile: dto.mobile.trim(),
        district: dto.district.trim(),
        subject: dto.subject.trim(),
        message: dto.message.trim(),
        status: EnquiryStatus.NEW,
      },
    });
    this.logger.log(
      `Received contact enquiry ${enquiry.id} (${enquiry.subject})`,
    );
    return {
      id: enquiry.id,
      status: enquiry.status,
      createdAt: enquiry.createdAt,
      message: "Enquiry received successfully.",
    };
  }

  async findAll(status?: EnquiryStatus, page = 1, limit = 50) {
    const safePage = page > 0 ? page : 1;
    const safeLimit = limit > 0 ? Math.min(limit, 100) : 50;
    const where: Prisma.ContactEnquiryWhereInput = status ? { status } : {};

    const [items, total] = await Promise.all([
      this.prisma.contactEnquiry.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.contactEnquiry.count({ where }),
    ]);

    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async updateStatus(id: string, status: EnquiryStatus) {
    const existing = await this.prisma.contactEnquiry.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Contact enquiry "${id}" was not found.`);
    }
    return this.prisma.contactEnquiry.update({
      where: { id },
      data: { status },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.contactEnquiry.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Contact enquiry "${id}" was not found.`);
    }
    await this.prisma.contactEnquiry.delete({ where: { id } });
    return { deleted: true, id };
  }
}
