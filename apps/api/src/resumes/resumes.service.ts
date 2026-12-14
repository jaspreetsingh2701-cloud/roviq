import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { UpdateResumeDto } from './dto/update-resume.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ResumesService {
  constructor(private readonly prisma: PrismaService) {}

  create(ownerId: string, title: string, content?: Record<string, unknown>) {
    return this.prisma.resume.create({
      data: {
        ownerId,
        title,
        ...(content ? { content: content as Prisma.InputJsonValue } : {}),
      },
      select: {
        id: true,
        title: true,
        status: true,
        schemaVersion: true,
        createdAt: true,
        updatedAt: true,
      },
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
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findOne(ownerId: string, id: string) {
    const resume = await this.prisma.resume.findFirst({
      where: { id, ownerId },
    });

    if (!resume) {
      throw new NotFoundException('Resume not found.');
    }

    return resume;
  }

  async update(ownerId: string, id: string, input: UpdateResumeDto) {
    const result = await this.prisma.resume.updateMany({
      where: { id, ownerId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.content !== undefined
          ? { content: input.content as Prisma.InputJsonValue }
          : {}),
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Resume not found.');
    }

    return this.findOne(ownerId, id);
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const result = await this.prisma.resume.deleteMany({
      where: { id, ownerId },
    });

    if (result.count === 0) {
      throw new NotFoundException('Resume not found.');
    }
  }
}
