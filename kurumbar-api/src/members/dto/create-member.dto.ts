import {
  IsEnum,
  IsIn,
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

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export class CreateMemberDto {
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
  @IsString()
  @Matches(/^[6-9]\d{9}$/, {
    message:
      "Mobile must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9",
  })
  @TrimString()
  mobile!: string;

  @IsNotEmpty()
  @IsEnum(Gender, {
    message: "Gender must be MALE, FEMALE, or OTHER",
  })
  gender!: Gender;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  @TrimString()
  dob?: string;

  @IsOptional()
  @IsIn(BLOOD_GROUPS, {
    message: "Blood group must be a valid ABO/Rh group (e.g., O+, AB-)",
  })
  @TrimString()
  bloodGroup?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  fatherName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  @TrimString()
  maritalStatus?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  childrenMale?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  childrenFemale?: number;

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
  constituency?: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  @TrimString()
  address!: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{6}$/, {
    message: "Pincode must be exactly 6 digits",
  })
  @TrimString()
  pincode!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  kulam!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  kuladeivam?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @TrimString()
  education?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @TrimString()
  professionSector?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @TrimString()
  jobTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  @TrimString()
  houseType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  @TrimString()
  landAvailable?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  @TrimString()
  landDetails?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  photoUrl?: string;

  @IsOptional()
  @IsString()
  @Matches(/^XXXX-XXXX-\d{4}$/, {
    message: "Aadhaar must be masked in format XXXX-XXXX-1234",
  })
  @TrimString()
  aadhaarMasked?: string;
}
