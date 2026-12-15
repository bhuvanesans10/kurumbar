import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { Type } from "class-transformer";
import { Gender } from "src/prisma/generated/enums";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class CreateMatrimonyDto {
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  nameTa!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  nameEn!: string;

  @IsNotEmpty()
  @IsEnum(Gender, {
    message: "Gender must be MALE, FEMALE, or OTHER",
  })
  gender!: Gender;

  @IsNotEmpty()
  @Type(() => Number)
  @IsInt()
  @Min(18)
  @Max(100)
  age!: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  @TrimString()
  dob?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  @TrimString()
  birthTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  @TrimString()
  height?: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @TrimString()
  education!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  @TrimString()
  profession!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @TrimString()
  income?: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  kulam!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  subKulam?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  kuladeivam?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @TrimString()
  raasi?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @TrimString()
  nakshatram?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @TrimString()
  lagnam?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @TrimString()
  dosham?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  siblings?: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  district!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  fatherName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  motherName?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^(\+?91[\s-]?)?[6-9]\d{9}$/, {
    message: "Contact phone must be a valid 10-digit Indian mobile number",
  })
  @TrimString()
  contactPhone!: string;

  @IsOptional()
  @IsString()
  @TrimString()
  photoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  @TrimString()
  horoscopeDate?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  horoscopeUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @TrimString()
  horoscopeFileName?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(12)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  rasiChart?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(12)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  navamsamChart?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(600)
  @TrimString()
  expectations?: string;
}
