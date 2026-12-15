import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from "class-validator";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class VerifyOtpDto {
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
  @Matches(/^\d{6}$/, {
    message: "OTP must be a 6-digit numeric code",
  })
  @TrimString()
  otp!: string;

  @IsOptional()
  @IsIn(["REGISTRATION", "LOGIN"])
  purpose?: "REGISTRATION" | "LOGIN";
}
