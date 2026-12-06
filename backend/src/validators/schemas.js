import { z } from 'zod';

/* ----------------------------- primitives ----------------------------- */
const uuid = z.string().uuid('Must be a valid UUID.');
const email = z.string().trim().toLowerCase().email('Enter a valid e-mail address.');
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

const title = (max) =>
  z
    .string()
    .trim()
    .min(1, 'This field is required.')
    .max(max, `Must be ${max} characters or fewer.`);

const role = z.enum(['admin', 'member', 'viewer'], {
  errorMap: () => ({ message: "Role must be one of: admin, member, viewer." }),
});

/* ------------------------------- auth -------------------------------- */

// Reset links are only ever requested by email address; the response is the
// same whether or not the account exists.
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
});

// The recovery access token comes from the Supabase email link, so it is a
// JWT: long, and not something to pattern-match beyond a length floor.
export const resetPasswordSchema = z.object({
  accessToken: z.string().trim().min(20, 'A valid reset token is required.').max(4096),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be 72 characters or fewer.')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});
export const registerSchema = z.object({
  fullName: title(80),
  email,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required.'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10, 'refreshToken is required.'),
});

/* ------------------------------ profiles ----------------------------- */
export const updateProfileSchema = z
  .object({
    fullName: title(80).optional(),
    jobTitle: z.string().trim().max(80).optional(),
    avatarUrl: z.string().trim().url('Must be a valid URL.').optional().or(z.literal('')),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const userSearchSchema = z.object({
  search: z.string().trim().min(2, 'Search needs at least 2 characters.').max(80),
});

/* ------------------------------- boards ------------------------------ */
const background = z.enum([
  // current palette
  'blue', 'green', 'orange', 'red', 'purple', 'grey',
  // earlier pastel names, kept so older boards stay editable
  'sand', 'sage', 'mist', 'clay', 'lilac', 'stone',
  'ocean', 'sunset', 'forest', 'grape', 'slate', 'candy',
]);

export const createBoardSchema = z.object({
  title: title(120),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  background: background.optional(),
});

export const updateBoardSchema = z
  .object({
    title: title(120).optional(),
    description: z.string().trim().max(2000).optional().or(z.literal('')),
    background: background.optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const addMemberSchema = z.object({
  email,
  role: role.default('member'),
});

export const updateMemberSchema = z.object({ role });

/* ------------------------------- lists ------------------------------- */
export const createListSchema = z.object({ title: title(80) });

export const updateListSchema = z.object({
  title: title(80),
});

export const reorderSchema = z.object({
  orderedIds: z.array(uuid).min(1, 'orderedIds cannot be empty.'),
});

/* ------------------------------- cards ------------------------------- */
const priority = z.enum(['low', 'medium', 'high', 'urgent']);

export const createCardSchema = z.object({
  title: title(200),
  description: z.string().trim().max(5000).optional().or(z.literal('')),
  priority: priority.optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD format.').optional().or(z.literal('')),
  assigneeId: uuid.optional().or(z.literal('')),
});

export const updateCardSchema = z
  .object({
    title: title(200).optional(),
    description: z.string().trim().max(5000).optional().or(z.literal('')),
    priority: priority.optional(),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD format.').optional().or(z.literal('')),
    assigneeId: uuid.optional().or(z.literal('')),
    isDone: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const moveCardSchema = z.object({
  listId: uuid,
  position: z.coerce.number().int().min(0, 'position must be 0 or greater.'),
});

/* ---------------------- checklists and labels ------------------------ */
export const createChecklistSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
});

export const createChecklistItemSchema = z.object({
  text: title(300),
});

export const updateChecklistItemSchema = z
  .object({
    text: title(300).optional(),
    isCompleted: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide text or isCompleted.',
  });

export const labelColor = z.enum(['red', 'orange', 'yellow', 'green', 'blue', 'purple'], {
  errorMap: () => ({ message: 'Color must be one of: red, orange, yellow, green, blue, purple.' }),
});

export const createLabelSchema = z.object({
  name: title(40),
  color: labelColor.default('blue'),
});

export const updateLabelSchema = z
  .object({
    name: title(40).optional(),
    color: labelColor.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide a name or a color.',
  });

/* ------------------------------ comments ----------------------------- */
export const createCommentSchema = z.object({
  body: title(1000),
});
