import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  Req,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from "@nestjs/swagger";
import { MembersService } from "./members.service";
import { CreateMemberDto } from "./dto/create-member.dto";
import { UpdateMemberDto } from "./dto/update-member.dto";
import { UpdateMemberStatusDto } from "./dto/update-member-status.dto";
import { QueryMembersDto } from "./dto/query-members.dto";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { OtpService } from "src/otp/otp.service";
import { AuthenticatedFastifyRequest } from "src/auth/jwt-auth.guard";

@ApiTags("Members")
@Controller("members")
export class MembersController {
  constructor(
    private readonly membersService: MembersService,
    private readonly otpService: OtpService,
  ) {}

  @Post()
  @Public()
  @RateLimit({ limit: 5, windowMs: 60_000 })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Register a new member (requires verified OTP token)",
  })
  @ApiResponse({ status: 201, description: "Member registered successfully" })
  async create(
    @Body() createMemberDto: CreateMemberDto,
    @Headers("x-otp-verification-token") verificationToken?: string,
  ) {
    await this.otpService.verifyAndConsumeVerificationToken(
      verificationToken,
      createMemberDto.mobile,
      "REGISTRATION",
    );
    return this.membersService.create(createMemberDto);
  }

  @Get()
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "List member applications (Admin only)" })
  async findAll(@Query() query: QueryMembersDto) {
    return this.membersService.findAll(query);
  }

  @Get("me")
  @ApiBearerAuth()
  @Roles("MEMBER")
  @ApiOperation({ summary: "Get currently authenticated member's own profile" })
  async getMe(@Req() req: AuthenticatedFastifyRequest) {
    if (!req.user) {
      throw new UnauthorizedException("Authentication required.");
    }
    return this.membersService.findById(req.user.sub);
  }

  @Get("verify/:membershipId")
  @Public()
  @RateLimit({ limit: 30, windowMs: 60_000 })
  @ApiOperation({
    summary:
      "Verify member identity by membership ID (public minimal projection)",
  })
  async verify(@Param("membershipId") membershipId: string) {
    return this.membersService.findPublicVerificationByMembershipId(
      membershipId,
    );
  }

  @Get(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Get member details by database ID (Admin only)" })
  async findOne(@Param("id") id: string) {
    return this.membersService.findById(id);
  }

  @Patch(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Edit member details (Admin only)" })
  async update(@Param("id") id: string, @Body() dto: UpdateMemberDto) {
    return this.membersService.update(id, dto);
  }

  @Patch(":id/status")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({
    summary: "Approve or reject member registration (Admin only)",
  })
  async updateStatus(
    @Param("id") id: string,
    @Body() dto: UpdateMemberStatusDto,
  ) {
    return this.membersService.updateStatus(id, dto.status);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN")
  @ApiOperation({ summary: "Delete a member record (Super Admin only)" })
  async remove(@Param("id") id: string) {
    return this.membersService.remove(id);
  }
}
