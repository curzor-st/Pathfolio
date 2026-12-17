import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { supabase } from '../src/config/supabase.js';

describe('ProfileRepository Layer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('findByUserId should query profiles table with user_id', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1', user_id: 'u1', role: 'student' },
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ maybeSingle: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const result = await ProfileRepository.findByUserId('u1', false);

    expect(result).toEqual({ id: 'p1', user_id: 'u1', role: 'student' });
    expect(supabase.from).toHaveBeenCalledWith('profiles');
  });

  it('findById should query profiles table with id', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1', user_id: 'u1' },
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ maybeSingle: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const result = await ProfileRepository.findById('p1', false);

    expect(result).toEqual({ id: 'p1', user_id: 'u1' });
  });

  it('upsert should upsert profile data on conflict user_id', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1', user_id: 'u1', role: 'student' },
      error: null,
    });
    const mockSelect = vi.fn().mockReturnValue({ single: mockSingle });
    const mockUpsert = vi.fn().mockReturnValue({ select: mockSelect });
    vi.spyOn(supabase, 'from').mockReturnValue({ upsert: mockUpsert });

    const result = await ProfileRepository.upsert({ user_id: 'u1', role: 'student' }, false);

    expect(result).toEqual({ id: 'p1', user_id: 'u1', role: 'student' });
  });

  it('updateByUserId should update profile', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1', user_id: 'u1', headline: 'Engineer' },
      error: null,
    });
    const mockSelect = vi.fn().mockReturnValue({ single: mockSingle });
    const mockEq = vi.fn().mockReturnValue({ select: mockSelect });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ update: mockUpdate });

    const result = await ProfileRepository.updateByUserId('u1', { headline: 'Engineer' }, false);

    expect(result.headline).toBe('Engineer');
  });

  it('findByUsernameOrSlug should query username first and return profile', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1', username: 'alexrivera' },
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ maybeSingle: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const result = await ProfileRepository.findByUsernameOrSlug('alexrivera', false);

    expect(result.username).toBe('alexrivera');
  });

  it('isUsernameTaken should return boolean', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 'p1' },
      error: null,
    });
    const mockNeq = vi.fn().mockReturnValue({ maybeSingle: mockSingle });
    const mockIlike = vi.fn().mockReturnValue({ neq: mockNeq });
    const mockSelect = vi.fn().mockReturnValue({ ilike: mockIlike });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const isTaken = await ProfileRepository.isUsernameTaken('alex', 'u2', false);

    expect(isTaken).toBe(true);
  });

  it('isSlugTaken should return boolean', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: null,
      error: null,
    });
    const mockNeq = vi.fn().mockReturnValue({ maybeSingle: mockSingle });
    const mockIlike = vi.fn().mockReturnValue({ neq: mockNeq });
    const mockSelect = vi.fn().mockReturnValue({ ilike: mockIlike });
    vi.spyOn(supabase, 'from').mockReturnValue({ select: mockSelect });

    const isTaken = await ProfileRepository.isSlugTaken('unique-slug', 'p1', false);

    expect(isTaken).toBe(false);
  });

  it('updateSettings should upsert portfolio_settings', async () => {
    const mockSingle = vi.fn().mockResolvedValueOnce({
      data: { id: 's1', profile_id: 'p1', visibility: 'public' },
      error: null,
    });
    const mockSelect = vi.fn().mockReturnValue({ single: mockSingle });
    const mockUpsert = vi.fn().mockReturnValue({ select: mockSelect });
    vi.spyOn(supabase, 'from').mockReturnValue({ upsert: mockUpsert });

    const result = await ProfileRepository.updateSettings('p1', { visibility: 'public' }, false);

    expect(result.visibility).toBe('public');
  });
});
