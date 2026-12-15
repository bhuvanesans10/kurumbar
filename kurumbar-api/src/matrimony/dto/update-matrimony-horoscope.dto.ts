import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import { TrimString } from "src/common/decorators/trim-string.decorator";

export class UpdateMatrimonyHoroscopeDto {
  @IsNotEmpty()
  @IsString()
  @TrimString()
  horoscopeUrl!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @TrimString()
  horoscopeFileName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  @TrimString()
  horoscopeDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @TrimString()
  contactPhone?: string;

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
}
