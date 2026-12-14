import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateResumeDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>;
}
