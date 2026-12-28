import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "src/prisma/prisma.service";
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettingsService,
} from "./site-settings.service";

describe("SiteSettingsService", () => {
  let service: SiteSettingsService;
  let prismaMock: {
    siteSetting: {
      findUnique: jest.Mock;
      upsert: jest.Mock;
    };
  };
  let moduleRef: TestingModule;

  beforeEach(async () => {
    prismaMock = {
      siteSetting: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn(
          async ({
            create,
            update,
          }: {
            create: Record<string, unknown>;
            update: Record<string, unknown>;
          }) => ({
            ...create,
            ...update,
            updatedAt: new Date("2026-12-28T00:00:00Z"),
          }),
        ),
      },
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        SiteSettingsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get<SiteSettingsService>(SiteSettingsService);
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it("returns default settings when no row exists in database", async () => {
    const settings = await service.getSettings();
    expect(settings.helplinePhone).toBe(DEFAULT_SITE_SETTINGS.helplinePhone);
    expect(settings.whatsappNumber).toBe(DEFAULT_SITE_SETTINGS.whatsappNumber);
    expect(prismaMock.siteSetting.findUnique).toHaveBeenCalledWith({
      where: { id: "default" },
    });
  });

  it("upserts only defined fields on updateSettings", async () => {
    const updated = await service.updateSettings({
      helplinePhone: "+91 98765 43210",
      heroTitleEn: "Kurumbar Federation",
    });

    expect(updated.helplinePhone).toBe("+91 98765 43210");
    expect(updated.heroTitleEn).toBe("Kurumbar Federation");
    expect(prismaMock.siteSetting.upsert).toHaveBeenCalledTimes(1);
  });
});
