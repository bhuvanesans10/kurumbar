import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { NotFoundException } from "@nestjs/common";
import { ContactService } from "./contact.service";
import { PrismaService } from "src/prisma/prisma.service";
import { EnquiryStatus } from "src/prisma/generated/enums";

describe("ContactService", () => {
  let service: ContactService;
  let prismaMock: {
    contactEnquiry: {
      create: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    siteSetting: {
      findUnique: jest.Mock;
    };
  };
  let configMock: { get: jest.Mock };
  let moduleRef: TestingModule;

  const mockEnquiry = {
    id: "clenq123456",
    name: "K. Senthil",
    mobile: "9876543210",
    district: "Salem",
    subject: "Membership Support",
    message: "Please help verify my membership ID.",
    status: EnquiryStatus.NEW,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prismaMock = {
      contactEnquiry: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      siteSetting: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    configMock = {
      get: jest.fn().mockReturnValue(undefined),
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        ContactService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: configMock },
      ],
    }).compile();

    service = moduleRef.get<ContactService>(ContactService);
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it("creates a trimmed contact enquiry with NEW status", async () => {
    prismaMock.contactEnquiry.create.mockResolvedValue(mockEnquiry);

    const res = await service.create({
      name: "  K. Senthil ",
      mobile: " 9876543210 ",
      district: " Salem ",
      subject: " Membership Support ",
      message: " Please help verify my membership ID. ",
    });

    expect(prismaMock.contactEnquiry.create).toHaveBeenCalledWith({
      data: {
        name: "K. Senthil",
        mobile: "9876543210",
        district: "Salem",
        subject: "Membership Support",
        message: "Please help verify my membership ID.",
        status: EnquiryStatus.NEW,
      },
    });
    expect(res.id).toBe(mockEnquiry.id);
    expect(res.status).toBe(EnquiryStatus.NEW);
  });

  it("lists paginated contact enquiries filtered by status", async () => {
    prismaMock.contactEnquiry.findMany.mockResolvedValue([mockEnquiry]);
    prismaMock.contactEnquiry.count.mockResolvedValue(1);

    const res = await service.findAll(EnquiryStatus.NEW, 1, 200);
    expect(res.limit).toBe(100);
    expect(res.items).toHaveLength(1);
    expect(prismaMock.contactEnquiry.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: EnquiryStatus.NEW },
        take: 100,
      }),
    );
  });

  it("updates enquiry status and throws NotFoundException for unknown ID", async () => {
    prismaMock.contactEnquiry.findUnique.mockResolvedValue(mockEnquiry);
    prismaMock.contactEnquiry.update.mockResolvedValue({
      ...mockEnquiry,
      status: EnquiryStatus.RESOLVED,
    });

    const updated = await service.updateStatus(
      mockEnquiry.id,
      EnquiryStatus.RESOLVED,
    );
    expect(updated.status).toBe(EnquiryStatus.RESOLVED);

    prismaMock.contactEnquiry.findUnique.mockResolvedValue(null);
    await expect(
      service.updateStatus("missing", EnquiryStatus.RESOLVED),
    ).rejects.toThrow(NotFoundException);
  });
});
