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
import { JobsService } from "./jobs.service";
import { CreateJobDto } from "./dto/create-job.dto";
import { UpdateJobDto } from "./dto/update-job.dto";
import { UpdateJobStatusDto } from "./dto/update-job-status.dto";
import { QueryJobsDto } from "./dto/query-jobs.dto";
import { Public } from "src/decorators/public.decorator";
import { Roles } from "src/decorators/roles.decorator";
import { RateLimit } from "src/decorators/rate-limit.decorator";
import { AuthenticatedFastifyRequest } from "src/auth/jwt-auth.guard";
import { isAdminRole } from "src/auth/auth.types";

@ApiTags("Jobs")
@Controller("jobs")
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Post a job vacancy (வேலைவாய்ப்பு பதிவு)" })
  @ApiResponse({ status: 201, description: "Job posted successfully" })
  async create(@Body() createJobDto: CreateJobDto) {
    return this.jobsService.create(createJobDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: "List job postings with filters" })
  async findAll(
    @Query() query: QueryJobsDto,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.jobsService.findAll(query, isAdminRole(req?.user?.role));
  }

  @Get(":id")
  @Public()
  @ApiOperation({ summary: "Get job details by ID" })
  async findOne(
    @Param("id") id: string,
    @Req() req?: AuthenticatedFastifyRequest,
  ) {
    return this.jobsService.findById(id, isAdminRole(req?.user?.role));
  }

  @Patch(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Edit job posting details (Admin only)" })
  async update(@Param("id") id: string, @Body() dto: UpdateJobDto) {
    return this.jobsService.update(id, dto);
  }

  @Patch(":id/status")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Update job posting status (Admin only)" })
  async updateStatus(@Param("id") id: string, @Body() dto: UpdateJobStatusDto) {
    return this.jobsService.updateStatus(id, dto.status);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @Roles("SUPER_ADMIN", "MODERATOR")
  @ApiOperation({ summary: "Delete job posting (Admin only)" })
  async remove(@Param("id") id: string) {
    return this.jobsService.remove(id);
  }
}
