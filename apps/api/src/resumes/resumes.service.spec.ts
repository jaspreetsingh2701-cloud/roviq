import { PrismaService } from '../database/prisma.service';
import { ResumesService } from './resumes.service';

describe('ResumesService', () => {
  const tx = {
    resume: { create: jest.fn(), update: jest.fn() },
    resumeVersion: { create: jest.fn(), findFirst: jest.fn() },
  };
  const prisma = {
    resume: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    resumeVersion: { findMany: jest.fn(), findFirst: jest.fn() },
    $transaction: jest.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
  };

  const service = new ResumesService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(tx));
  });

  it('scopes resume listing to the authenticated owner', async () => {
    prisma.resume.findMany.mockResolvedValue([]);
    await service.findAll('user-123');
    expect(prisma.resume.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: 'user-123' } }),
    );
  });

  it('creates the initial immutable version with a new resume', async () => {
    tx.resume.create.mockResolvedValue({
      id: 'resume-id', ownerId: 'user-123', title: 'First resume', schemaVersion: 1, content: { resume: {} },
    });
    tx.resumeVersion.create.mockResolvedValue({});
    await service.create('user-123', 'First resume', { resume: {} });

    expect(tx.resumeVersion.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        resumeId: 'resume-id',
        version: 1,
        title: 'First resume',
        content: { resume: {} },
      }),
    });
  });

  it('creates a new snapshot for each update', async () => {
    prisma.resume.findFirst.mockResolvedValue({ id: 'resume-id', ownerId: 'user-123' });
    tx.resume.update.mockResolvedValue({
      id: 'resume-id', title: 'Updated resume', schemaVersion: 1, content: { resume: { summary: 'Updated' } },
    });
    tx.resumeVersion.findFirst.mockResolvedValue({ version: 2 });
    tx.resumeVersion.create.mockResolvedValue({});

    await service.update('user-123', 'resume-id', { title: 'Updated resume' });

    expect(tx.resumeVersion.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        resumeId: 'resume-id',
        version: 3,
        title: 'Updated resume',
      }),
    });
  });

  it('does not update a resume outside the authenticated owner scope', async () => {
    prisma.resume.findFirst.mockResolvedValue(null);
    await expect(service.update('user-123', 'resume-id', { title: 'Changed' })).rejects.toThrow('Resume not found.');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('lists versions only after verifying resume ownership', async () => {
    prisma.resume.findFirst.mockResolvedValue({ id: 'resume-id', ownerId: 'user-123' });
    prisma.resumeVersion.findMany.mockResolvedValue([]);
    await service.findVersions('user-123', 'resume-id');

    expect(prisma.resumeVersion.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { resumeId: 'resume-id' } }),
    );
  });

  it('restores an owned snapshot as a new version instead of rewriting history', async () => {
    prisma.resume.findFirst.mockResolvedValue({ id: 'resume-id', ownerId: 'user-123' });
    prisma.resumeVersion.findFirst.mockResolvedValue({
      id: 'version-1', resumeId: 'resume-id', version: 1, title: 'Earlier title',
      schemaVersion: 1, content: { resume: { summary: 'Earlier' } },
    });
    tx.resumeVersion.findFirst.mockResolvedValue({ version: 4 });
    tx.resume.update.mockResolvedValue({
      id: 'resume-id', title: 'Earlier title', schemaVersion: 1, content: { resume: { summary: 'Earlier' } },
    });
    tx.resumeVersion.create.mockResolvedValue({});

    await service.restoreVersion('user-123', 'resume-id', 'version-1');

    expect(tx.resumeVersion.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ resumeId: 'resume-id', version: 5, title: 'Earlier title' }),
    });
  });

  it('does not delete a resume outside the authenticated owner scope', async () => {
    prisma.resume.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.remove('user-123', 'resume-id')).rejects.toThrow('Resume not found.');
  });
});
