import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateContactEnquiryDto } from "./dto/create-contact-enquiry.dto";
import { EnquiryStatus } from "src/prisma/generated/enums";
import { Prisma } from "src/prisma/generated/client";

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);
  private static readonly EMAIL_TIMEOUT_MS = 5000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private async notifyByEmail(enquiry: {
    id: string;
    name: string;
    mobile: string;
    district: string;
    subject: string;
    message: string;
  }): Promise<boolean> {
    const resendApiKey = this.configService
      .get<string>("RESEND_API_KEY")
      ?.trim();
    const mailFrom = this.configService.get<string>("MAIL_FROM")?.trim();
    if (
      !resendApiKey ||
      !mailFrom ||
      resendApiKey === "your value here" ||
      mailFrom === "your value here"
    ) {
      return false;
    }

    const customRecipient = this.configService
      .get<string>("CONTACT_NOTIFY_EMAIL")
      ?.trim();
    let recipients = ["megamalaimadam@gmail.com", "rsptamilnadu@gmail.com"];
    if (customRecipient && customRecipient !== "your value here") {
      recipients = customRecipient
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean);
    } else {
      const settings = await this.prisma.siteSetting
        ?.findUnique({ where: { id: "default" } })
        .catch(() => null);
      if (settings) {
        recipients = Array.from(
          new Set(
            [settings.contactEmail, settings.supportEmail]
              .map((e) => e?.trim())
              .filter((e): e is string => Boolean(e)),
          ),
        );
      }
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: mailFrom,
          to: recipients,
          subject: `[Kurumbar Enquiry] ${enquiry.subject} — ${enquiry.name}`,
          text: [
            `New Enquiry Received (${enquiry.id})`,
            `Name: ${enquiry.name}`,
            `Mobile: ${enquiry.mobile}`,
            `District: ${enquiry.district}`,
            `Subject: ${enquiry.subject}`,
            "",
            "Message:",
            enquiry.message,
          ].join("\n"),
        }),
        signal: AbortSignal.timeout(ContactService.EMAIL_TIMEOUT_MS),
      });
      if (!res.ok) {
        this.logger.warn(
          `Contact email notification failed with status ${res.status}`,
        );
        return false;
      }
      return true;
    } catch (error) {
      this.logger.warn(
        `Contact email notification error: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }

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
    const emailSent = await this.notifyByEmail(enquiry);
    return {
      id: enquiry.id,
      status: enquiry.status,
      createdAt: enquiry.createdAt,
      emailSent,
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
