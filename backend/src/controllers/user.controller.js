import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dbError } from '../utils/dbError.js';

/** GET /api/users/me */
export const getMyProfile = asyncHandler(async (req, res) => {
  const { data, error } = await req.db
    .from('profiles')
    .select('id, email, full_name, job_title, avatar_url, created_at, updated_at')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) throw dbError(error);
  if (!data) throw ApiError.notFound('Profile not found.');
  res.json({ profile: data });
});

/** PATCH /api/users/me */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const { fullName, jobTitle, avatarUrl } = req.validated.body;

  const patch = {};
  if (fullName !== undefined) patch.full_name = fullName;
  if (jobTitle !== undefined) patch.job_title = jobTitle;
  if (avatarUrl !== undefined) patch.avatar_url = avatarUrl || null;

  const { data, error } = await req.db
    .from('profiles')
    .update(patch)
    .eq('id', req.user.id)
    .select('id, email, full_name, job_title, avatar_url, updated_at')
    .maybeSingle();

  if (error) throw dbError(error);
  if (!data) throw ApiError.notFound('Profile not found.');
  res.json({ message: 'Profile updated.', profile: data });
});

/** GET /api/users?search=  (used by the "invite member" dialog) */
export const searchUsers = asyncHandler(async (req, res) => {
  const { search } = req.validated.query;

  // Strip characters that carry meaning in a PostgREST filter expression so a
  // search term cannot inject extra conditions, then escape LIKE wildcards.
  const clean = search.replace(/[,()*:"'\\]/g, ' ').trim();
  if (clean.length < 2) return res.json({ users: [] });
  const term = clean.replace(/([%_])/g, '\\$1');

  const { data, error } = await req.db
    .from('profiles')
    // The invite flow resolves e-mail server-side, so never return it here.
    .select('id, full_name, avatar_url')
    .or(`email.ilike.%${term}%,full_name.ilike.%${term}%`)
    .limit(10);

  if (error) throw dbError(error);
  res.json({ users: data ?? [] });
});
