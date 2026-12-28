import { IsEmail, IsOptional, IsString, MaxLength } from "class-validator";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class UpdateSiteSettingsDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  @TrimString()
  helplinePhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @TrimString()
  whatsappNumber?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  @TrimString()
  contactEmail?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  @TrimString()
  supportEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  @TrimString()
  officeAddressTa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  @TrimString()
  officeAddressEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  heroTitleTa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  heroTitleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  @TrimString()
  heroSubtitleTa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  @TrimString()
  heroSubtitleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  aboutTitleTa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  aboutTitleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2500)
  @TrimString()
  aboutBodyTa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2500)
  @TrimString()
  aboutBodyEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2_000_000)
  @TrimString()
  aboutImageUrl?: string;
}
