import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "src/decorators/public.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { AuthService } from "./auth.service";
import { AdminLoginDto } from "./dto/admin-login.dto";
import { AuthenticatedFastifyRequest } from "./jwt-auth.guard";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("admin/login")
  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Authenticate administrator and receive JWT token" })
  async adminLogin(@Body() dto: AdminLoginDto) {
    return this.authService.adminLogin(dto.email, dto.password);
  }

  @Get("me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get currently authenticated admin or member" })
  async getMe(@Req() req: AuthenticatedFastifyRequest) {
    if (!req.user) {
      throw new UnauthorizedException("Authentication required.");
    }
    return this.authService.getCurrentUser(req.user);
  }
}
