import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnnualReviewPage } from './AnnualReviewPage';

vi.mock('react-router-dom', () => ({ useParams: () => ({ spaceId: 's' }) }));
vi.mock('./yearbook', () => ({
  loadYear: vi.fn().mockResolvedValue({
    name: '测试',
    space: '测试空间',
    end: '2026-12-24',
    timezone: 'Asia/Shanghai',
    days: [],
    months: [],
    personal: [],
    shared: [],
    seconds: 0,
  }),
}));
afterEach(cleanup);

describe('annual review opening', () => {
  it('requires a sufficient pull and ignores cancelled drags', async () => {
    render(<AnnualReviewPage />);
    const handle = screen.getByRole('button', { name: '点亮年终总结' });
    function pointer(type: string, y: number) {
      const event = new Event(type, { bubbles: true });
      Object.assign(event, {
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientY: y,
      });
      fireEvent(handle, event);
    }
    pointer('pointerdown', 0);
    pointer('pointermove', 20);
    pointer('pointerup', 20);
    fireEvent.click(handle, { detail: 1 });
    expect(
      screen.queryByRole('region', { name: '年度回顾' }),
    ).not.toBeInTheDocument();
    expect(handle).toHaveAccessibleName('点亮年终总结');
    pointer('pointerdown', 0);
    pointer('pointermove', 60);
    pointer('pointercancel', 60);
    expect(handle).toHaveAccessibleName('点亮年终总结');
    expect(
      screen.queryByRole('region', { name: '年度回顾' }),
    ).not.toBeInTheDocument();
    pointer('pointerdown', 0);
    pointer('pointermove', 60);
    pointer('pointerup', 60);
    expect(
      await screen.findByRole('region', { name: '年度回顾' }),
    ).toBeInTheDocument();
  });
  it('reveals the preview on accessible activation and can replay', async () => {
    render(<AnnualReviewPage />);
    expect(
      screen.queryByRole('region', { name: '年度回顾' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '点亮年终总结' }));
    expect(
      await screen.findByRole('region', { name: '年度回顾' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/今年在这个空间还没有计入/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '下一页' }));
    fireEvent.click(screen.getByRole('button', { name: /重新点灯/ }));
    expect(
      screen.queryByRole('region', { name: '年度回顾' }),
    ).not.toBeInTheDocument();
  });
});
