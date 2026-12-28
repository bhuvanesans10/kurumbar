import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { GalleryService } from "./gallery.service";

describe("GalleryService", () => {
  let service: GalleryService;
  let prismaMock: {
    galleryPhoto: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let moduleRef: TestingModule;

  beforeEach(async () => {
    prismaMock = {
      galleryPhoto: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(
          async ({ data }: { data: Record<string, unknown> }) => ({
            id: "gal_1",
            ...data,
          }),
        ),
        update: jest.fn(
          async ({
            where,
            data,
          }: {
            where: { id: string };
            data: Record<string, unknown>;
          }) => ({
            id: where.id,
            ...data,
          }),
        ),
        delete: jest.fn(async ({ where }: { where: { id: string } }) => ({
          id: where.id,
        })),
      },
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        GalleryService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get<GalleryService>(GalleryService);
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it("creates a gallery photo with trimmed fields and defaults", async () => {
    const created = await service.create({
      titleTa: "  கோவில் விழா  ",
      imageUrl: "  /images/realistic/temple_heritage.jpg  ",
    });

    expect(created.titleTa).toBe("கோவில் விழா");
    expect(created.category).toBe("HERITAGE");
    expect(created.isPublished).toBe(true);
  });

  it("throws NotFoundException when updating or deleting missing photo", async () => {
    await expect(
      service.update("missing_id", { titleTa: "Updated" }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.remove("missing_id")).rejects.toThrow(
      NotFoundException,
    );
  });

  it("updates and deletes an existing gallery photo", async () => {
    prismaMock.galleryPhoto.findUnique.mockResolvedValue({
      id: "gal_1",
      titleTa: "Old",
    });

    const updated = await service.update("gal_1", {
      titleTa: "New Title",
      isPublished: false,
    });
    expect(updated.titleTa).toBe("New Title");
    expect(updated.isPublished).toBe(false);

    const removed = await service.remove("gal_1");
    expect(removed).toEqual({ deleted: true, id: "gal_1" });
  });
});
