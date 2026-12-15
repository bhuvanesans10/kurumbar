import { IsEnum, IsNotEmpty } from "class-validator";
import { EnquiryStatus } from "src/prisma/generated/enums";

export class UpdateEnquiryStatusDto {
  @IsNotEmpty()
  @IsEnum(EnquiryStatus)
  status!: EnquiryStatus;
}
