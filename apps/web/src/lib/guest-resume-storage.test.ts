import { readGuestResumes, writeGuestResumes } from './guest-resume-storage';

describe('guest resume storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('stores and reads guest resumes in the current browser', () => {
    const resumes = [{ id: 'resume-1', title: 'Sample resume' }];

    writeGuestResumes(resumes);

    expect(readGuestResumes()).toEqual(resumes);
  });

  it('returns an empty list when stored data is malformed', () => {
    window.localStorage.setItem('roviq.guest.resumes', '{invalid');

    expect(readGuestResumes()).toEqual([]);
  });

  it('returns an empty list when no guest drafts have been saved', () => {
    expect(readGuestResumes()).toEqual([]);
  });
});
