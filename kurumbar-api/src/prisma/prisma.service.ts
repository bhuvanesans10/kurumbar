import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
  InternalServerErrorException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "src/prisma/generated/client";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnApplicationShutdown
{
  private static readonly logger = new Logger(PrismaService.name, {
    timestamp: true,
  });

  constructor(configService: ConfigService) {
    const primaryUrl = configService
      .get<string>("POSTGRES_PRIMARY_DB_URL")
      ?.trim();
    if (!primaryUrl) {
      const errorMessage =
        "POSTGRES_PRIMARY_DB_URL environment variable is missing.";
      PrismaService.logger.error(errorMessage);
      throw new InternalServerErrorException(errorMessage);
    }
    super({
      adapter: new PrismaPg({ connectionString: primaryUrl }),
    });
  }

  async onModuleInit(): Promise<void> {
    PrismaService.logger.log("PrismaService initialized");
    await this.$connect();
    PrismaService.logger.log("Database connection established");
  }

  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
    PrismaService.logger.log("Database connection closed");
  }
}
