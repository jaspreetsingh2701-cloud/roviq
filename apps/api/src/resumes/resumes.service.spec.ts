import { PrismaService } from '../database/prisma.service';
import { ResumesService } from './resumes.service';

describe('ResumesService', () => {
  const prisma = {
    resume: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  const service = new ResumesService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('scopes resume listing to the authenticated owner', async () => {
    prisma.resume.findMany.mockResolvedValue([]);

    await service.findAll('user-123');

    expect(prisma.resume.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: 'user-123' } }),
    );
  });

  it('updates a resume only within the authenticated owner scope', async () => {
    prisma.resume.updateMany.mockResolvedValue({ count: 1 });
    prisma.resume.findFirst.mockResolvedValue({ id: 'resume-id', ownerId: 'user-123' });

    await service.update('user-123', 'resume-id', { title: 'Updated resume' });

    expect(prisma.resume.updateMany).toHaveBeenCalledWith({
      where: { id: 'resume-id', ownerId: 'user-123' },
      data: { title: 'Updated resume' },
    });
  });

  it('does not update a resume outside the authenticated owner scope', async () => {
    prisma.resume.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.update('user-123', 'resume-id', { title: 'Changed' })).rejects.toThrow('Resume not found.');
    expect(prisma.resume.updateMany).toHaveBeenCalledWith({
      where: { id: 'resume-id', ownerId: 'user-123' },
      data: { title: 'Changed' },
    });
  });

  it('does not delete a resume outside the authenticated owner scope', async () => {
    prisma.resume.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.remove('user-123', 'resume-id')).rejects.toThrow('Resume not found.');
    expect(prisma.resume.deleteMany).toHaveBeenCalledWith({
      where: { id: 'resume-id', ownerId: 'user-123' },
    });
  });
});
