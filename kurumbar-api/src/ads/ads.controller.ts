import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { AdsService } from "./ads.service";
import { CreateAdDto } from "./dto/create-ad.dto";
import { UpdateAdDto } from "./dto/update-ad.dto";

@ApiTags("Advertisements")
@Controller("ads")
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: "List active brand and shop advertisements" })
  async findAllPublic() {
    return this.adsService.findAllPublic();
  }

  @Get("admin/all")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "List all advertisements for admin management" })
  async findAllAdmin() {
    return this.adsService.findAllAdmin();
  }

  @Post()
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create a brand or shop advertisement (Admin only)",
  })
  @ApiResponse({
    status: 201,
    description: "Advertisement created successfully",
  })
  async create(@Body() createAdDto: CreateAdDto) {
    return this.adsService.create(createAdDto);
  }

  @Patch(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({
    summary: "Update a brand or shop advertisement (Admin only)",
  })
  async update(@Param("id") id: string, @Body() updateAdDto: UpdateAdDto) {
    return this.adsService.update(id, updateAdDto);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({
    summary: "Delete a brand or shop advertisement (Admin only)",
  })
  async remove(@Param("id") id: string) {
    return this.adsService.remove(id);
  }
}
