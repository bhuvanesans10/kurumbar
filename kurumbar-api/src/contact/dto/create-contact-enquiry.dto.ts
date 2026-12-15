import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class CreateContactEnquiryDto {
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  name!: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, {
    message:
      "Mobile must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9",
  })
  @TrimString()
  mobile!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  district!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  subject!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @MaxLength(2000)
  @TrimString()
  message!: string;
}
