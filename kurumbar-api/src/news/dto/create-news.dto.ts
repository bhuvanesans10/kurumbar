import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { NewsCategory } from "src/prisma/generated/enums";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class CreateNewsDto {
  @IsNotEmpty()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  @TrimString()
  titleTa!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  titleEn?: string;

  @IsNotEmpty()
  @IsEnum(NewsCategory)
  category!: NewsCategory;

  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  @TrimString()
  summaryTa!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @TrimString()
  summaryEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  @TrimString()
  content?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  @TrimString()
  eventDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @TrimString()
  eventLocation?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean = true;
}
