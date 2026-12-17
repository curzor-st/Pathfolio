import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SkillRepository } from '../src/repositories/skill.repository.js';
import { supabase } from '../src/config/supabase.js';

describe('SkillRepository Layer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('findByProfileId should query skills table with profile_id', async () => {
    const mockOrder = vi.fn().mockResolvedValueOnce({
      data: [{ id: 's1', name: 'JavaScript' }],
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const result = await SkillRepository.findByProfileId('p1', {}, false);

    expect(result).toHaveLength(1);
    expect(supabase.from).toHaveBeenCalledWith('skills');
  });

  it('findById should query skills table by ID', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 's1', name: 'TypeScript' },
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ maybeSingle: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const result = await SkillRepository.findById('s1', false);

    expect(result.name).toBe('TypeScript');
  });

  it('create should insert into skills table', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 's1', name: 'Python', category: 'programming' },
      error: null,
    });
    const mockSelect = vi.fn().mockReturnValue({ single: mockSingle });
    const mockInsert = vi.fn().mockReturnValue({ select: mockSelect });
    vi.spyOn(supabase, 'from').mockReturnValue({ insert: mockInsert });

    const result = await SkillRepository.create({
      profileId: 'p1',
      name: 'Python',
      category: 'programming',
    }, false);

    expect(result.name).toBe('Python');
    expect(supabase.from).toHaveBeenCalledWith('skills');
  });

  it('delete should delete skill from table', async () => {
    const mockEq = vi.fn().mockResolvedValueOnce({ error: null });
    const mockDelete = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ delete: mockDelete });

    const result = await SkillRepository.delete('s1', false);
    expect(result).toBe(true);
  });
});
