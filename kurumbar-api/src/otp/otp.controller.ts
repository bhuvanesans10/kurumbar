import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Public } from "src/decorators/public.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { OtpService } from "./otp.service";
import { SendOtpDto } from "./dto/send-otp.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";

@ApiTags("OTP Verification")
@Controller("otp")
export class OtpController {
  constructor(private readonly otpService: OtpService) {}

  @Post("send")
  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Send a 6-digit OTP to an Indian mobile number" })
  @ApiResponse({ status: 200, description: "OTP generated/dispatched" })
  @ApiResponse({ status: 409, description: "Mobile already registered" })
  @ApiResponse({
    status: 429,
    description: "Resend cooldown or rate limit active",
  })
  async sendOtp(@Body() dto: SendOtpDto) {
    return this.otpService.sendOtp(dto);
  }

  @Post("verify")
  @Public()
  @RateLimit({ limit: 15, windowMs: 60_000 })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Verify a 6-digit mobile OTP code" })
  @ApiResponse({ status: 200, description: "OTP verified successfully" })
  @ApiResponse({ status: 400, description: "Invalid or expired OTP" })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.otpService.verifyOtp(dto);
  }
}
