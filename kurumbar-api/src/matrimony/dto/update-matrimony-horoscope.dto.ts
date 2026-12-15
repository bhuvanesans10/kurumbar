import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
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

export class UpdateMatrimonyHoroscopeDto {
  @IsNotEmpty()
  @IsString()
  @TrimString()
  horoscopeUrl!: string;

  @IsOptional()
  @IsString()
  @TrimString()
  horoscopeFileName?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  horoscopeDate?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  raasi?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  nakshatram?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  lagnam?: string;

  @IsOptional()
  @IsString()
  @TrimString()
  dosham?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(12)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  rasiChart?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(12)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  navamsamChart?: string[];
}
