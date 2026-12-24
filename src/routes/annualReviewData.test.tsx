import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { it, expect, vi, afterEach } from 'vitest';
import { AnnualReviewPage } from './AnnualReviewPage';
vi.mock('react-router-dom', () => ({ useParams: () => ({ spaceId: 's' }) }));
vi.mock('./yearbook', () => ({
  loadYear: vi.fn().mockRejectedValue(new Error('offline')),
}));
afterEach(cleanup);
it('fails closed when the account cannot be read', async () => {
  render(<AnnualReviewPage />);
  fireEvent.click(screen.getByRole('button', { name: '点亮年终总结' }));
  expect(await screen.findByText('真实数据暂不可用')).toBeInTheDocument();
  expect(
    screen.queryByRole('region', { name: '年度回顾' }),
  ).not.toBeInTheDocument();
});
