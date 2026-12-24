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
import { Roles } from "src/decorators/roles.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { AuthService } from "./auth.service";
import { AdminLoginDto } from "./dto/admin-login.dto";
import {
  AdminChangePasswordDto,
  AdminSetupPasswordDto,
  CreateAdminUserDto,
} from "./dto/admin-password.dto";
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

  @Post("admin/setup-password")
  @Public()
  @RateLimit({ limit: 5, windowMs: 60_000 })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Set up or reset an admin password" })
  async setupOrResetPassword(@Body() dto: AdminSetupPasswordDto) {
    return this.authService.setupOrResetAdminPassword(dto);
  }

  @Post("admin/change-password")
  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Change admin password using email and current password",
  })
  async changePassword(@Body() dto: AdminChangePasswordDto) {
    return this.authService.changeAdminPassword(dto);
  }

  @Get("admin/users")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN")
  @ApiOperation({ summary: "List all admin users (Super Admin only)" })
  async listAdminUsers() {
    return this.authService.listAdminUsers();
  }

  @Post("admin/users")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new admin user (Super Admin only)" })
  async createAdminUser(@Body() dto: CreateAdminUserDto) {
    return this.authService.createAdminUser(dto);
  }
}
