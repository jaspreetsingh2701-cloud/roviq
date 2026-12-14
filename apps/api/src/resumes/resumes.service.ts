import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { UpdateResumeDto } from './dto/update-resume.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ResumesService {
  constructor(private readonly prisma: PrismaService) {}

  create(ownerId: string, title: string, content?: Record<string, unknown>) {
    return this.prisma.$transaction(async (tx) => {
      const resume = await tx.resume.create({
        data: {
          ownerId,
          title,
          ...(content ? { content: content as Prisma.InputJsonValue } : {}),
        },
      });

      await tx.resumeVersion.create({
        data: {
          resumeId: resume.id,
          version: 1,
          title: resume.title,
          schemaVersion: resume.schemaVersion,
          content: resume.content === null ? Prisma.JsonNull : (resume.content as Prisma.InputJsonValue),
        },
      });

      return resume;
    });
  }

  findAll(ownerId: string) {
    return this.prisma.resume.findMany({
      where: { ownerId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        status: true,
        schemaVersion: true,
        parentResumeId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async createVariant(ownerId: string, masterId: string, title: string) {
    const master = await this.findOne(ownerId, masterId);
    if (master.parentResumeId) throw new BadRequestException('Create variants from the master resume, not from another variant.');
    return this.prisma.$transaction(async (tx) => {
      const variant = await tx.resume.create({ data: {
        ownerId, title, status: master.status, schemaVersion: master.schemaVersion,
        content: master.content === null ? Prisma.JsonNull : (master.content as Prisma.InputJsonValue),
        parentResumeId: master.id,
      } });
      await tx.resumeVersion.create({ data: {
        resumeId: variant.id, version: 1, title: variant.title, schemaVersion: variant.schemaVersion,
        content: variant.content === null ? Prisma.JsonNull : (variant.content as Prisma.InputJsonValue),
      } });
      return variant;
    });
  }

  async findVariants(ownerId: string, masterId: string) {
    const master = await this.findOne(ownerId, masterId);
    if (master.parentResumeId) throw new BadRequestException('Variant lists are available from the master resume.');
    return this.prisma.resume.findMany({
      where: { ownerId, parentResumeId: masterId }, orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, status: true, schemaVersion: true, parentResumeId: true, createdAt: true, updatedAt: true },
    });
  }
  async findOne(ownerId: string, id: string) {
    const resume = await this.prisma.resume.findFirst({ where: { id, ownerId } });
    if (!resume) throw new NotFoundException('Resume not found.');
    return resume;
  }

  async findVersions(ownerId: string, id: string) {
    await this.findOne(ownerId, id);
    return this.prisma.resumeVersion.findMany({
      where: { resumeId: id },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        title: true,
        schemaVersion: true,
        createdAt: true,
      },
    });
  }

  async restoreVersion(ownerId: string, id: string, versionId: string) {
    await this.findOne(ownerId, id);
    const snapshot = await this.prisma.resumeVersion.findFirst({
      where: { id: versionId, resumeId: id },
    });
    if (!snapshot) throw new NotFoundException('Resume version not found.');

    return this.prisma.$transaction(async (tx) => {
      const latest = await tx.resumeVersion.findFirst({
        where: { resumeId: id },
        orderBy: { version: 'desc' },
        select: { version: true },
      });
      const restored = await tx.resume.update({
        where: { id },
        data: {
          title: snapshot.title,
          schemaVersion: snapshot.schemaVersion,
          content: snapshot.content === null ? Prisma.JsonNull : (snapshot.content as Prisma.InputJsonValue),
        },
      });
      await tx.resumeVersion.create({
        data: {
          resumeId: id,
          version: (latest?.version ?? 0) + 1,
          title: restored.title,
          schemaVersion: restored.schemaVersion,
          content: restored.content === null ? Prisma.JsonNull : (restored.content as Prisma.InputJsonValue),
        },
      });
      return restored;
    });
  }

  async update(ownerId: string, id: string, input: UpdateResumeDto) {
    await this.findOne(ownerId, id);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.resume.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.content !== undefined ? { content: input.content as Prisma.InputJsonValue } : {}),
        },
      });
      const latest = await tx.resumeVersion.findFirst({
        where: { resumeId: id },
        orderBy: { version: 'desc' },
        select: { version: true },
      });
      await tx.resumeVersion.create({
        data: {
          resumeId: id,
          version: (latest?.version ?? 0) + 1,
          title: updated.title,
          schemaVersion: updated.schemaVersion,
          content: updated.content === null ? Prisma.JsonNull : (updated.content as Prisma.InputJsonValue),
        },
      });
      return updated;
    });
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const result = await this.prisma.resume.deleteMany({ where: { id, ownerId } });
    if (result.count === 0) throw new NotFoundException('Resume not found.');
  }
}
