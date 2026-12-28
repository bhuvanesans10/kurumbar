import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { SentryModule } from "@sentry/nestjs/setup";
import { LoggerModule } from "./common/logger/logger.module";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { RateLimitGuard } from "./common/guards/rate-limit.guard";
import { MembersModule } from "./members/members.module";
import { MatrimonyModule } from "./matrimony/matrimony.module";
import { MarketModule } from "./market/market.module";
import { JobsModule } from "./jobs/jobs.module";
import { NewsModule } from "./news/news.module";
import { OtpModule } from "./otp/otp.module";
import { ContactModule } from "./contact/contact.module";
import { StatsModule } from "./stats/stats.module";
import { AdsModule } from "./ads/ads.module";
import { SiteSettingsModule } from "./site-settings/site-settings.module";
import { GalleryModule } from "./gallery/gallery.module";
import { ShutdownObserver } from "./util/middlewares/shutdown-observer";

@Module({
  imports: [
    LoggerModule,
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    HealthModule,
    MembersModule,
    OtpModule,
    MatrimonyModule,
    MarketModule,
    JobsModule,
    NewsModule,
    ContactModule,
    StatsModule,
    AdsModule,
    SiteSettingsModule,
    GalleryModule,
    SentryModule.forRoot(),
  ],
  providers: [
    ShutdownObserver,
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
