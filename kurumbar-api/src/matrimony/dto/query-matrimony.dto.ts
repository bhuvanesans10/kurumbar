import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { Transform, Type } from "class-transformer";
import { Gender, MatrimonyStatus } from "src/prisma/generated/enums";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class QueryMatrimonyDto {
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsEnum(MatrimonyStatus)
  status?: MatrimonyStatus;

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  includeAll?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  kulam?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  district?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
