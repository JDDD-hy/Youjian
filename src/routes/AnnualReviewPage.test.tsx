import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AnnualReviewPage } from './AnnualReviewPage';

afterEach(cleanup);

describe('annual review opening', () => {
  it('requires a sufficient pull and ignores cancelled drags', () => {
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
    pointer('pointerdown', 0);
    pointer('pointermove', 60);
    pointer('pointercancel', 60);
    expect(
      screen.queryByRole('region', { name: '年度回顾' }),
    ).not.toBeInTheDocument();
    pointer('pointerdown', 0);
    pointer('pointermove', 60);
    pointer('pointerup', 60);
    expect(
      screen.getByRole('region', { name: '年度回顾' }),
    ).toBeInTheDocument();
  });
  it('reveals the preview on accessible activation and can replay', () => {
    render(<AnnualReviewPage />);
    expect(
      screen.queryByRole('region', { name: '年度回顾' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '点亮年终总结' }));
    expect(
      screen.getByRole('region', { name: '年度回顾' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        '人物、日期与数量为模拟数据；功能与成就定义来自现有友间。',
      ),
    ).toBeInTheDocument();
    for (let index = 0; index < 6; index++)
      fireEvent.click(screen.getByRole('button', { name: '下一页' }));
    fireEvent.click(screen.getByRole('button', { name: /重新点灯/ }));
    expect(
      screen.queryByRole('region', { name: '年度回顾' }),
    ).not.toBeInTheDocument();
  });
});
