import { z } from 'zod';

export const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  preferred_city: z.string().optional().default('Dhaka'),
  budget_tier: z.enum(['Low', 'Medium', 'High']).optional().default('Medium'),
});

export const VerifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6, 'OTP must be 6 digits'),
});

export const ResendOtpSchema = z.object({
  email: z.string().email(),
  purpose: z.enum(['REGISTER', 'RESET_PASSWORD']).default('REGISTER'),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const ResetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const UpdateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  preferred_city: z.string().min(2).optional(),
  budget_tier: z.enum(['Low', 'Medium', 'High']).optional(),
  bio: z.string().max(240).optional(),
  interests: z.array(z.string().min(1).max(40)).max(12).optional(),
  default_budget: z.number().int().min(1000).max(500000).optional(),
  currency: z.enum(['BDT', 'USD', 'EUR', 'GBP']).optional(),
  unit_system: z.enum(['metric', 'imperial']).optional(),
  notify_prefs: z
    .object({
      destination_matches: z.boolean(),
      route_advisories: z.boolean(),
      price_drops: z.boolean(),
      shared_views: z.boolean(),
    })
    .optional(),
  avatar_url: z
    .string()
    .max(90000)
    .regex(/^data:image\/(jpeg|png|webp);base64,/, 'Avatar must be a JPEG, PNG or WebP image')
    .nullable()
    .optional(),
});

export const ChangePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(6, 'New password must be at least 6 characters'),
});

export const DeleteAccountSchema = z.object({
  password: z.string().optional(),
  confirm: z.string().optional(),
});

