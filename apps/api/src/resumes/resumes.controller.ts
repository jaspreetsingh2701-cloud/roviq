import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthenticatedRequest, SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { CreateResumeDto } from './dto/create-resume.dto';
import { UpdateResumeDto } from './dto/update-resume.dto';
import { ResumesService } from './resumes.service';

@Controller('resumes')
@UseGuards(SupabaseAuthGuard)
export class ResumesController {
  constructor(private readonly resumesService: ResumesService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateResumeDto) {
    return this.resumesService.create(request.user.id, body.title, body.content);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.resumesService.findAll(request.user.id);
  }

  @Post(':id/variants')
  createVariant(@Req() request: AuthenticatedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body() body: CreateResumeDto) {
    return this.resumesService.createVariant(request.user.id, id, body.title);
  }

  @Get(':id/variants')
  findVariants(@Req() request: AuthenticatedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.resumesService.findVariants(request.user.id, id);
  }

  @Get(':id/versions')
  findVersions(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.resumesService.findVersions(request.user.id, id);
  }

  @Post(':id/versions/:versionId/restore')
  restoreVersion(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('versionId', new ParseUUIDPipe()) versionId: string,
  ) {
    return this.resumesService.restoreVersion(request.user.id, id, versionId);
  }

  @Get(':id')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.resumesService.findOne(request.user.id, id);
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateResumeDto,
  ) {
    return this.resumesService.update(request.user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.resumesService.remove(request.user.id, id);
  }
}
