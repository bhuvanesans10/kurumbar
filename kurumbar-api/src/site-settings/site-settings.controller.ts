import { Body, Controller, Get, Patch } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { SiteSettingsService } from "./site-settings.service";
import { UpdateSiteSettingsDto } from "./dto/update-site-settings.dto";

@ApiTags("Site Settings")
@Controller("site-settings")
export class SiteSettingsController {
  constructor(private readonly siteSettingsService: SiteSettingsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: "Get public website settings and CMS content" })
  async getSettings() {
    return this.siteSettingsService.getSettings();
  }

  @Patch()
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Update website settings and CMS content (Admin)" })
  async updateSettings(@Body() dto: UpdateSiteSettingsDto) {
    return this.siteSettingsService.updateSettings(dto);
  }
}
