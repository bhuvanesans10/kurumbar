import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class AdminSetupPasswordDto {
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(160)
  @TrimString()
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @TrimString()
  name?: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  setupKey?: string;
}

export class AdminChangePasswordDto {
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(160)
  @TrimString()
  email!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  currentPassword!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}

export class CreateAdminUserDto {
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(160)
  @TrimString()
  email!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @TrimString()
  name!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsString()
  role?: "SUPER_ADMIN" | "MODERATOR";
}
