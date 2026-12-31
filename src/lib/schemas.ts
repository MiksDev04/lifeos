import { z } from 'zod';

/** Converts ZodError issues into a flat field-name -> message map. */
export function mapZodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) {
      out[key] = issue.message;
    }
  }
  return out;
}

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email address is required.').email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
    email: z.string().trim().min(1, 'Email address is required.').email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((val) => val.password === val.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
  email: z.string().trim().min(1, 'Email address is required.').email('Enter a valid email address.'),
});

export const workoutFocusSchema = z.object({
  focus: z.string().trim().min(1, 'Workout focus cannot be empty.').max(80, 'Keep focus under 80 characters.'),
});

export const exerciseSchema = z.object({
  name: z.string().trim().min(1, 'Exercise name is required.').max(100, 'Keep name under 100 characters.'),
  sets: z.coerce.number().int('Sets must be a whole number.').min(1, 'At least 1 set is required.').max(50, 'Maximum 50 sets.'),
  reps: z.string().trim().min(1, 'Repetitions are required.').max(40, 'Keep reps under 40 characters.'),
  weight: z.string().trim().max(40, 'Keep weight under 40 characters.'),
  duration: z.string().trim().max(40, 'Keep duration under 40 characters.'),
  notes: z.string().trim().max(300, 'Keep notes under 300 characters.'),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required.').max(120, 'Keep title under 120 characters.'),
  description: z.string().trim().max(500, 'Keep description under 500 characters.'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid due date.'),
  priority: z.enum(['High', 'Medium', 'Low']),
  category: z.string().trim().min(1, 'Category is required.'),
  status: z.enum(['Pending', 'In Progress', 'Completed']),
});

export const otakuCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required.').max(40, 'Keep category name under 40 characters.'),
});

export const otakuItemSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(120, 'Keep title under 120 characters.'),
  categoryId: z.string().trim().min(1, 'Please select a category.'),
  type: z.string().trim().min(1, 'Type is required (choose a preset or enter a custom type).').max(40, 'Keep type under 40 characters.'),
  status: z.enum([
    'Plan to Watch/Read',
    'Currently Watching/Reading',
    'Completed',
    'On Hold',
    'Dropped',
  ]),
  rating: z.union([
    z.literal(''),
    z.coerce.number().min(1, 'Rating must be between 1 and 10.').max(10, 'Rating must be between 1 and 10.'),
  ]),
  coverUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+/i.test(val) || /^data:image\/.+/.test(val),
      'Enter a valid http(s) image URL or leave blank.'
    ),
  notes: z.string().trim().max(600, 'Keep notes under 600 characters.'),
});

export const goalSchema = z.object({
  title: z.string().trim().min(1, 'Goal title is required.').max(120, 'Keep title under 120 characters.'),
  description: z.string().trim().max(500, 'Keep description under 500 characters.'),
  category: z.string().trim().min(1, 'Category is required.'),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid target date.'),
});

export const milestoneSchema = z.object({
  title: z.string().trim().min(1, 'Milestone title is required.').max(120, 'Keep milestone title under 120 characters.'),
});

export const goalProgressSchema = z.object({
  progress: z.coerce.number().min(0, 'Progress must be 0–100.').max(100, 'Progress must be 0–100.'),
  note: z.string().trim().max(300, 'Keep note under 300 characters.'),
});

/** Lightweight structural validation for persisted LocalStorage state. */
export const storageEnvelopeSchema = z.object({
  version: z.number().optional(),
  auth: z.object({
    isAuthenticated: z.boolean(),
    currentUser: z
      .object({
        id: z.string(),
        name: z.string(),
        email: z.string(),
        createdAt: z.string(),
        updatedAt: z.string(),
      })
      .nullable(),
    users: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        email: z.string(),
        createdAt: z.string(),
        updatedAt: z.string(),
      })
    ),
  }),
  settings: z.object({
    theme: z.enum(['light', 'dark']),
    defaultPageSize: z.number().int().min(4).max(50),
  }),
  workoutPlans: z.record(z.unknown()),
  workoutSessions: z.record(z.unknown()),
  tasks: z.array(z.unknown()),
  taskEvents: z.array(z.unknown()),
  otakuCategories: z.array(z.unknown()),
  otakuItems: z.array(z.unknown()),
  goals: z.array(z.unknown()),
  goalProgressHistory: z.array(z.unknown()),
});
