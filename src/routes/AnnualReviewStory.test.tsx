import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnnualReviewStory } from './AnnualReviewStory';

afterEach(cleanup);
const award = {
  achievement_id: 'a',
  achievement_type: 'night_owl',
  earned_at: '2026-08-03T11:00:00Z',
};
const year = {
  name: '测试',
  space: '测试空间',
  timezone: 'Asia/Shanghai',
  end: '2026-12-24',
  months: [0, 3600, 0, 0, 0, 0],
  days: [
    {
      local_date: '2026-08-03',
      credited_focus_seconds: 3600,
      checkin_completed: true,
    },
  ],
  seconds: 3600,
  personal: [award],
  shared: [{ ...award, achievement_type: 'focus_relay' }],
};

describe('annual review simulated story', () => {
  it('walks through every chapter and replays only on request', () => {
    const replay = vi.fn();
    render(<AnnualReviewStory year={year} onReplay={replay} />);
    expect(screen.getByRole('button', { name: '上一页' })).toBeDisabled();
    const titles = [
      '01 · 时间',
      '02 · 日历',
      '个人成就',
      '共同成就',
      '尾声 · 2027',
    ];
    for (const title of titles) {
      fireEvent.click(screen.getByRole('button', { name: '下一页' }));
      expect(
        screen.getByRole('heading', { level: 2, name: title }),
      ).toHaveFocus();
      expect(
        screen.getByRole('region', { name: '年度回顾' }),
      ).not.toHaveTextContent(/送出.*支持|回复|收到.*回应/);
    }
    expect(screen.getByRole('button', { name: '下一页' })).toBeDisabled();
    expect(replay).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /重新点灯/ }));
    expect(replay).toHaveBeenCalledOnce();
  });

  it('supports chapter jumps, keyboard navigation and horizontal touch without hijacking vertical scrolling', () => {
    render(<AnnualReviewStory year={year} onReplay={() => {}} />);
    const story = screen.getByRole('region', { name: '年度回顾' });
    fireEvent.click(screen.getByRole('button', { name: '第 4 页：个人成就' }));
    expect(
      screen.getByRole('heading', { level: 2, name: '个人成就' }),
    ).toBeInTheDocument();
    fireEvent.keyDown(story, { key: 'ArrowLeft' });
    expect(
      screen.getByRole('heading', { level: 2, name: '02 · 日历' }),
    ).toBeInTheDocument();
    fireEvent.touchStart(story, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(story, {
      changedTouches: [{ clientX: 190, clientY: 300 }],
    });
    expect(
      screen.getByRole('heading', { level: 2, name: '02 · 日历' }),
    ).toBeInTheDocument();
    fireEvent.touchStart(story, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(story, {
      changedTouches: [{ clientX: 70, clientY: 105 }],
    });
    expect(
      screen.getByRole('heading', { level: 2, name: '个人成就' }),
    ).toBeInTheDocument();
  });
});
