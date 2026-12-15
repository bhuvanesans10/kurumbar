import { Module } from "@nestjs/common";
import { MembersService } from "./members.service";
import { MembersController } from "./members.controller";
import { PrismaModule } from "src/prisma/prisma.module";
import { OtpModule } from "src/otp/otp.module";

@Module({
  imports: [PrismaModule, OtpModule],
  controllers: [MembersController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
