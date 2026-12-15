const { z } = require('zod');
const { STATUSES } = require('../utils/constants');

// Forms send "" for empty inputs; treat that as "no value" (null clears a field on update).
const emptyToNull = (v) => (v === '' ? null : v);

const optionalText = (max) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `Must be at most ${max} characters`).nullable().optional());

const optionalDate = z.preprocess(
  emptyToNull,
  z.coerce.date({ invalid_type_error: 'Enter a valid date' }).nullable().optional()
);

const baseFields = {
  company: z.string().trim().min(1, 'Company is required').max(100),
  role: z.string().trim().min(1, 'Role is required').max(100),
  status: z.enum(STATUSES, { errorMap: () => ({ message: `Status must be one of: ${STATUSES.join(', ')}` }) }).optional(),
  location: optionalText(100),
  ctc: z.preprocess(
    emptyToNull,
    z.coerce.number({ invalid_type_error: 'CTC must be a number' }).min(0).max(1000, 'CTC (in LPA) looks too large').nullable().optional()
  ),
  jobLink: z.preprocess(emptyToNull, z.string().trim().url('Enter a valid URL').max(500).nullable().optional()),
  deadline: optionalDate,
  appliedDate: optionalDate,
  notes: optionalText(2000),
};

const baseSchema = z.object(baseFields);

const createApplicationSchema = baseSchema;

const updateApplicationSchema = baseSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, { message: 'Provide at least one field to update' });

const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'deadline', 'company']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

module.exports = { createApplicationSchema, updateApplicationSchema, listQuerySchema };
