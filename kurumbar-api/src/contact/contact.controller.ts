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
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { EnquiryStatus } from "src/prisma/generated/enums";
import { ContactService } from "./contact.service";
import { CreateContactEnquiryDto } from "./dto/create-contact-enquiry.dto";
import { UpdateEnquiryStatusDto } from "./dto/update-enquiry-status.dto";

@ApiTags("Contact Enquiries")
@Controller("contact")
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post()
  @Public()
  @RateLimit({ limit: 5, windowMs: 60_000 })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Submit a public contact enquiry" })
  async create(@Body() dto: CreateContactEnquiryDto) {
    return this.contactService.create(dto);
  }

  @Get()
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "List contact enquiries (Admin only)" })
  async findAll(
    @Query("status") status?: EnquiryStatus,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.contactService.findAll(
      status,
      page ? Number(page) : 1,
      limit ? Number(limit) : 50,
    );
  }

  @Patch(":id/status")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Update contact enquiry status (Admin only)" })
  async updateStatus(
    @Param("id") id: string,
    @Body() dto: UpdateEnquiryStatusDto,
  ) {
    return this.contactService.updateStatus(id, dto.status);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Delete a contact enquiry (Admin only)" })
  async remove(@Param("id") id: string) {
    return this.contactService.remove(id);
  }
}
