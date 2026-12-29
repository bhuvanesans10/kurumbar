import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from "@nestjs/swagger";
import { MatrimonyService } from "./matrimony.service";
import { CreateMatrimonyDto } from "./dto/create-matrimony.dto";
import { UpdateMatrimonyDto } from "./dto/update-matrimony.dto";
import { UpdateMatrimonyStatusDto } from "./dto/update-matrimony-status.dto";
import { UpdateMatrimonyHoroscopeDto } from "./dto/update-matrimony-horoscope.dto";
import { QueryMatrimonyDto } from "./dto/query-matrimony.dto";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { AuthenticatedFastifyRequest } from "src/auth/jwt-auth.guard";
import { isAdminRole } from "src/auth/auth.types";

@ApiTags("Matrimony")
@Controller("matrimony")
export class MatrimonyController {
  constructor(private readonly matrimonyService: MatrimonyService) {}

  @Post()
  @Public()
  @RateLimit({ limit: 5, windowMs: 60_000 })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Register a new matrimony profile (வரன் பதிவு)" })
  @ApiResponse({ status: 201, description: "Profile registered successfully" })
  async create(@Body() createMatrimonyDto: CreateMatrimonyDto) {
    return this.matrimonyService.create(createMatrimonyDto);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary:
      "List approved matrimony profiles (authenticated admins may pass includeAll=true)",
  })
  async findAll(
    @Query() query: QueryMatrimonyDto,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.matrimonyService.findAll(query, isAdminRole(req?.user?.role));
  }

  @Get("lookup/:profileId")
  @Public()
  @RateLimit({ limit: 20, windowMs: 60_000 })
  @ApiOperation({
    summary:
      "Lookup matrimony profile by registration profileId (e.g. KMP-M-101)",
  })
  async findByProfileId(
    @Param("profileId") profileId: string,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.matrimonyService.findByProfileId(
      profileId,
      isAdminRole(req?.user?.role),
      Boolean(req?.user),
    );
  }

  @Get(":id")
  @Public()
  @ApiOperation({
    summary: "Get full matrimony profile by ID (including horoscope)",
  })
  async findOne(
    @Param("id") id: string,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.matrimonyService.findById(
      id,
      isAdminRole(req?.user?.role),
      Boolean(req?.user),
    );
  }

  @Patch(":id/horoscope")
  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @ApiOperation({
    summary:
      "Upload or update horoscope (requires Admin JWT or matching registered contactPhone)",
  })
  async updateHoroscope(
    @Param("id") id: string,
    @Body() dto: UpdateMatrimonyHoroscopeDto,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.matrimonyService.updateHoroscope(
      id,
      dto,
      isAdminRole(req?.user?.role),
    );
  }

  @Patch(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Edit matrimony profile details (Admin only)" })
  async update(@Param("id") id: string, @Body() dto: UpdateMatrimonyDto) {
    return this.matrimonyService.update(id, dto);
  }

  @Patch(":id/status")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Update matrimony profile status (Admin only)" })
  async updateStatus(
    @Param("id") id: string,
    @Body() dto: UpdateMatrimonyStatusDto,
  ) {
    return this.matrimonyService.updateStatus(id, dto.status);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN")
  @ApiOperation({ summary: "Delete matrimony profile (Super Admin only)" })
  async remove(@Param("id") id: string) {
    return this.matrimonyService.remove(id);
  }
}
