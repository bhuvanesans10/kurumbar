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
import { NewsService } from "./news.service";
import { CreateNewsDto } from "./dto/create-news.dto";
import { UpdateNewsDto } from "./dto/update-news.dto";
import { QueryNewsDto } from "./dto/query-news.dto";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { AuthenticatedFastifyRequest } from "src/auth/jwt-auth.guard";
import { isAdminRole } from "src/auth/auth.types";

@ApiTags("News")
@Controller("news")
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Post()
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Publish news or announcement (Admin only)",
  })
  @ApiResponse({ status: 201, description: "News published successfully" })
  async create(@Body() createNewsDto: CreateNewsDto) {
    return this.newsService.create(createNewsDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: "List published news and announcements" })
  async findAll(
    @Query() query: QueryNewsDto,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.newsService.findAll(query, isAdminRole(req?.user?.role));
  }

  @Get(":id")
  @Public()
  @ApiOperation({ summary: "Get news article by ID" })
  async findOne(@Param("id") id: string) {
    return this.newsService.findById(id);
  }

  @Patch(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({
    summary: "Update or publish/unpublish news article (Admin only)",
  })
  async update(@Param("id") id: string, @Body() dto: UpdateNewsDto) {
    return this.newsService.update(id, dto);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Delete news article (Admin only)" })
  async remove(@Param("id") id: string) {
    return this.newsService.remove(id);
  }
}
