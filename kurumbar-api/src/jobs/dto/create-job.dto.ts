import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { JobType } from "src/prisma/generated/enums";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class CreateJobDto {
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @TrimString()
  titleTa!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @TrimString()
  titleEn!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @TrimString()
  company!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @TrimString()
  location!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  district!: string;

  @IsOptional()
  @IsEnum(JobType)
  jobType?: JobType = JobType.FULL_TIME;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @TrimString()
  salaryRange?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @TrimString()
  experience?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @TrimString()
  education?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  @TrimString()
  description?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(\+?91[\s-]?)?[6-9]\d{9}$/, {
    message: "Contact phone must be a valid 10-digit Indian mobile number",
  })
  @TrimString()
  contactPhone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  @TrimString()
  contactEmail?: string;
}
