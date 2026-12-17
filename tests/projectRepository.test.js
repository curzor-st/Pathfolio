import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ProjectRepository } from '../src/repositories/project.repository.js';
import { supabase } from '../src/config/supabase.js';

describe('ProjectRepository Layer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('findByProfileId should query projects table with profile_id and order by featured', async () => {
    const mockOrder2 = vi.fn().mockResolvedValueOnce({
      data: [{ id: 'p1', title: 'Portfolio Platform', is_featured: true, project_technologies: [] }],
      error: null,
    });
    const mockOrder1 = vi.fn().mockReturnValue({ order: mockOrder2 });
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder1 });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const result = await ProjectRepository.findByProfileId('prof-1', {}, false);

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Portfolio Platform');
    expect(supabase.from).toHaveBeenCalledWith('projects');
  });

  it('findById should query projects table by ID', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1', title: 'Compiler in Rust', project_technologies: [{ technology_name: 'Rust' }] },
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ maybeSingle: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const result = await ProjectRepository.findById('p1', false);

    expect(result.title).toBe('Compiler in Rust');
    expect(result.technologies).toContain('Rust');
  });

  it('create should insert into projects and project_technologies', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1', title: 'Distributed Key-Value Store' },
      error: null,
    });
    const mockSelect = vi.fn().mockReturnValue({ single: mockSingle });
    const mockInsert = vi.fn().mockReturnValue({ select: mockSelect });

    const mockTechSelect = vi.fn().mockResolvedValueOnce({
      data: [{ technology_name: 'Go' }],
      error: null,
    });
    const mockTechInsert = vi.fn().mockReturnValue({ select: mockTechSelect });

    vi.spyOn(supabase, 'from').mockImplementation((table) => {
      if (table === 'projects') return { insert: mockInsert };
      if (table === 'project_technologies') return { insert: mockTechInsert };
      return {};
    });

    const result = await ProjectRepository.create(
      { profileId: 'prof-1', title: 'Distributed Key-Value Store', description: 'Sample description' },
      ['Go'],
      false
    );

    expect(result.title).toBe('Distributed Key-Value Store');
    expect(result.technologies).toContain('Go');
  });

  it('delete should delete technologies and project', async () => {
    const mockEq = vi.fn().mockResolvedValue({ error: null });
    const mockDelete = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ delete: mockDelete });

    const result = await ProjectRepository.delete('p1', false);
    expect(result).toBe(true);
  });
});
