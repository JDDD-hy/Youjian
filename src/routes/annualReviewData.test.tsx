import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { annualReviewDataSchema } from './annualReviewData';
import { AnnualReviewPage } from './AnnualReviewPage';
import { AnnualReviewStory } from './AnnualReviewStory';

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
  vi.unstubAllGlobals();
});

const snapshot = {
  asOf: '2026-11-16T12:00:00Z',
  displayName: '测试成员',
  spaceName: '测试空间',
  timezone: 'Europe/Berlin',
  joinedAt: '2026-08-01T12:00:00Z',
  seconds: 7200,
  sessions: 4,
  activeDays: 2,
  goalDays: 1,
  months: [{ month: 8, seconds: 7200 }],
  categories: [{ category: 'study', seconds: 7200 }],
  peakHour: 10,
  personalCount: 1,
  personalHighlight: {
    achievement_id: 'personal',
    achievement_type: 'promise_keeper',
    earned_at: '2026-08-07T12:00:00Z',
    metadata: { stage_days: 7 },
  },
  completedGoals: 1,
  failedGoals: 0,
  goal: {
    type: 'group_total_minutes',
    period: 'weekly',
    target: 60,
    proposedAt: '2026-08-02T12:00:00Z',
    approvedAt: '2026-08-02T13:00:00Z',
    startsAt: '2026-08-03T00:00:00Z',
    completedAt: '2026-08-04T12:00:00Z',
  },
  sharedHighlights: [
    {
      achievement_id: 'shared',
      achievement_type: 'fellow_travelers',
      earned_at: '2026-08-06T12:00:00Z',
      metadata: { stage: 3 },
      participants: [
        {
          member_id: 'member',
          display_name: '测试成员',
          participation_days: 1,
        },
      ],
    },
  ],
};

describe('local real-data preview', () => {
  it('validates the snapshot and displays supplied numbers, dates and participants', () => {
    const data = annualReviewDataSchema.parse(snapshot);
    expect(() =>
      annualReviewDataSchema.parse({ ...snapshot, seconds: -1 }),
    ).toThrow();
    render(<AnnualReviewStory data={data} onReplay={() => {}} />);
    expect(screen.getByText('本地真实快照')).toBeInTheDocument();
    expect(screen.getByText(/你加入了测试空间/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '第 2 页：我的投入' }));
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(
      screen.getByText('2', { selector: '.review-number strong' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '第 6 页：共同成就' }));
    expect(screen.getByText(/8月6日 · 测试成员/)).toBeInTheDocument();
    expect(screen.getByText(/非实时连接/)).toBeInTheDocument();
    expect(screen.queryByText('模拟数据')).not.toBeInTheDocument();
  });

  it('shows a read error instead of silently substituting demo data', async () => {
    window.history.replaceState({}, '', '/annual-review?source=local');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(<AnnualReviewPage />);
    fireEvent.click(screen.getByRole('button', { name: '点亮年终总结' }));
    expect(await screen.findByText('真实数据暂不可用')).toBeInTheDocument();
    expect(screen.queryByText('模拟数据')).not.toBeInTheDocument();
  });
});
