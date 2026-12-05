import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from "class-validator";
import { Transform } from "class-transformer";

const TrimString = () =>
  Transform(({ value }) =>
    typeof value === "string"
      ? value.trim() === ""
        ? undefined
        : value.trim()
      : value,
  );

export class SendOtpDto {
  @IsNotEmpty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, {
    message:
      "Mobile must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9",
  })
  @TrimString()
  mobile!: string;

  @IsOptional()
  @IsString()
  @IsIn(["REGISTRATION", "LOGIN"])
  @TrimString()
  purpose?: "REGISTRATION" | "LOGIN";
}
