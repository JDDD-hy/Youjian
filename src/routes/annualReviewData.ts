import { z } from 'zod';
import { achievementSchema } from '../domain/achievementContract';

const nonnegative = z.number().finite().nonnegative();
export const annualReviewDataSchema = z.object({
  asOf: z.iso.datetime({ offset: true }),
  displayName: z.string(),
  spaceName: z.string(),
  timezone: z.string(),
  joinedAt: z.iso.datetime({ offset: true }),
  seconds: nonnegative,
  sessions: nonnegative.int(),
  activeDays: nonnegative.int(),
  goalDays: nonnegative.int(),
  months: z.array(
    z.object({ month: z.number().int().min(1).max(12), seconds: nonnegative }),
  ),
  categories: z.array(
    z.object({
      category: z.enum([
        'study',
        'work',
        'reading',
        'exercise',
        'life',
        'entertainment',
        'other',
      ]),
      seconds: nonnegative,
    }),
  ),
  peakHour: z.number().int().min(0).max(23),
  personalCount: nonnegative.int(),
  personalHighlight: achievementSchema,
  completedGoals: nonnegative.int(),
  failedGoals: nonnegative.int(),
  goal: z.object({
    type: z.enum([
      'group_total_minutes',
      'per_member_minutes',
      'shared_checkin_days',
    ]),
    period: z.enum(['daily', 'weekly', 'monthly']),
    target: nonnegative,
    proposedAt: z.iso.datetime({ offset: true }),
    approvedAt: z.iso.datetime({ offset: true }),
    startsAt: z.iso.datetime({ offset: true }),
    completedAt: z.iso.datetime({ offset: true }),
  }),
  sharedHighlights: z.array(achievementSchema),
});

export type AnnualReviewData = z.infer<typeof annualReviewDataSchema>;
