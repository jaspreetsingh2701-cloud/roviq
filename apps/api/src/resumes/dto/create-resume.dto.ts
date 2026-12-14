import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateResumeDto {
  @IsString()
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>;
}
