import { PartialType } from "@nestjs/swagger";
import { CreateMatrimonyDto } from "./create-matrimony.dto";

export class UpdateMatrimonyDto extends PartialType(CreateMatrimonyDto) {}
