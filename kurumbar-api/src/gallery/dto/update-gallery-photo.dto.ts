import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class UpdateGalleryPhotoDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  @TrimString()
  titleTa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  titleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  @TrimString()
  category?: string;

  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(3_000_000)
  @TrimString()
  imageUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
