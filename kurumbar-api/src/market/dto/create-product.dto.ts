import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { Type } from "class-transformer";
import { ProductCategory } from "src/prisma/generated/enums";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class CreateProductDto {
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
  @IsEnum(ProductCategory)
  category!: ProductCategory;

  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(100_000_000)
  price!: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  @TrimString()
  unit?: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  sellerName!: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^(\+?91[\s-]?)?[6-9]\d{9}$/, {
    message: "Seller phone must be a valid 10-digit Indian mobile number",
  })
  @TrimString()
  sellerPhone!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  sellerDistrict!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @TrimString()
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @TrimString()
  descriptionTa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @TrimString()
  descriptionEn?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  imageUrl?: string;
}
