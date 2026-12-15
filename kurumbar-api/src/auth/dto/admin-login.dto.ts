import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class AdminLoginDto {
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(160)
  @TrimString()
  email!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}
