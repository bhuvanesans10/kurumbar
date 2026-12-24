import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { AdvertisementStatus } from "src/prisma/generated/enums";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class CreateAdDto {
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @TrimString()
  shopName!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  businessType!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  @TrimString()
  businessDescription!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @TrimString()
  shopLocation!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  @TrimString()
  shopAddress!: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^(\+?91[\s-]?)?[6-9]\d{9}$/, {
    message: "Mobile number must be a valid 10-digit Indian mobile number",
  })
  @TrimString()
  mobileNumber!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @TrimString()
  websiteUrl?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  photos?: string[];

  @IsOptional()
  @IsEnum(AdvertisementStatus)
  status?: AdvertisementStatus;
}
