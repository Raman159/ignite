import { z } from 'zod';
import { text, password } from '../shared/http.js';
const email = z.string().trim().email().max(254).transform(s => s.toLowerCase());
export const controllerInput1 = z.object({
  name: text(160),
  email,
  password,
  role: z.enum(['company', 'ugc_creator']),
  gender: z.enum(['m', 'f', 'other', 'male', 'female', 'others'])
    .transform(value => value === 'male' ? 'm' : value === 'female' ? 'f' : value === 'others' ? 'other' : value)
    .default('other')
});
export const controllerInput2 = z.object({
  email,
  password: z.string().max(72).refine(s => Buffer.byteLength(s) <= 72)
});
export const controllerInput3 = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/)
});
export const controllerInput4 = z.object({
  email
});
export const controllerInput5 = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  password
});
export const controllerInput6 = z.object({
  currentPassword: z.string().min(1).max(72).refine(s => Buffer.byteLength(s) <= 72),
  newPassword: password
});
