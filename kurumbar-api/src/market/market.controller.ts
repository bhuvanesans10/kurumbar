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
import { MarketService } from "./market.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { UpdateProductStatusDto } from "./dto/update-product-status.dto";
import { QueryMarketDto } from "./dto/query-market.dto";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { AuthenticatedFastifyRequest } from "src/auth/jwt-auth.guard";
import { isAdminRole } from "src/auth/auth.types";

@ApiTags("Market")
@Controller("market")
export class MarketController {
  constructor(private readonly marketService: MarketService) {}

  @Post()
  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "List a product for sale (சந்தை பொருள் பதிவு)" })
  @ApiResponse({ status: 201, description: "Product listed successfully" })
  async create(@Body() createProductDto: CreateProductDto) {
    return this.marketService.create(createProductDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: "Browse marketplace products with filters" })
  async findAll(
    @Query() query: QueryMarketDto,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.marketService.findAll(query, isAdminRole(req?.user?.role));
  }

  @Get(":id")
  @Public()
  @ApiOperation({ summary: "Get product details by ID" })
  async findOne(
    @Param("id") id: string,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.marketService.findById(id, isAdminRole(req?.user?.role));
  }

  @Patch(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Edit marketplace listing details (Admin only)" })
  async update(@Param("id") id: string, @Body() dto: UpdateProductDto) {
    return this.marketService.update(id, dto);
  }

  @Patch(":id/status")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Update product status (Admin only)" })
  async updateStatus(
    @Param("id") id: string,
    @Body() dto: UpdateProductStatusDto,
  ) {
    return this.marketService.updateStatus(id, dto.status);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Delete marketplace listing (Admin only)" })
  async remove(@Param("id") id: string) {
    return this.marketService.remove(id);
  }
}
