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
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { GalleryService } from "./gallery.service";
import { CreateGalleryPhotoDto } from "./dto/create-gallery-photo.dto";
import { UpdateGalleryPhotoDto } from "./dto/update-gallery-photo.dto";

@ApiTags("Gallery")
@Controller("gallery")
export class GalleryController {
  constructor(private readonly galleryService: GalleryService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: "List published gallery photos" })
  async findAllPublic() {
    return this.galleryService.findAllPublic();
  }

  @Get("admin/all")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "List all gallery photos (Admin)" })
  async findAllAdmin() {
    return this.galleryService.findAllAdmin();
  }

  @Post()
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Add a gallery photo (Admin)" })
  async create(@Body() dto: CreateGalleryPhotoDto) {
    return this.galleryService.create(dto);
  }

  @Patch(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Update a gallery photo (Admin)" })
  async update(@Param("id") id: string, @Body() dto: UpdateGalleryPhotoDto) {
    return this.galleryService.update(id, dto);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Delete a gallery photo (Admin)" })
  async remove(@Param("id") id: string) {
    return this.galleryService.remove(id);
  }
}
