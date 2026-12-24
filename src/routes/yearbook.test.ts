import { it, expect, vi } from 'vitest';
import { loadYear } from './yearbook';
import { rpc } from '../lib/api';
vi.mock('../lib/api', async (original) => ({
  ...(await original<typeof import('../lib/api')>()),
  rpc: vi.fn(),
}));
const mock = vi.mocked(rpc);
function fixture(cross = false, empty = false) {
  mock.mockImplementation((name, args) => {
    const home = {
      space: { id: 's', name: '空间' },
      me: {
        member_id: 'self',
        display_name: '成员',
        profile_timezone: 'Asia/Shanghai',
      },
    };
    const awards = {
      space_id: 's',
      next_cursor: null,
      items:
        empty || name === 'list_personal_achievements'
          ? []
          : ['other', 'self', 'early'].map((member_id) => ({
              achievement_id: member_id,
              achievement_type: member_id,
              earned_at:
                member_id === 'early'
                  ? '2026-06-30T15:59:59Z'
                  : '2026-06-30T16:00:00Z',
              participants: [
                {
                  member_id: member_id === 'early' ? 'self' : member_id,
                  display_name: '成员',
                  participation_days: 1,
                },
              ],
            })),
    };
    const month = {
      ...args,
      space_id: cross ? 'wrong' : 's',
      timezone: 'Asia/Shanghai',
      days: [],
      credited_focus_seconds: 0,
    };
    return Promise.resolve({
      serverNow: '2026-08-01T00:00:00Z',
      requestId: 'test',
      data:
        name === 'get_home_snapshot'
          ? home
          : name === 'get_stats_summary'
            ? month
            : awards,
    });
  });
}
it('excludes shared achievements without this member', async () => {
  mock.mockClear();
  fixture();
  const result = await loadYear('s');
  expect(result.shared.map((a) => a.achievement_id)).toEqual(['self']);
  expect(
    mock.mock.calls
      .filter(([name]) => name === 'get_stats_summary')
      .map(([, args]) => args?.anchor_local_date),
  ).toEqual(['2026-07-01', '2026-08-01']);
  expect(result.months).toEqual([0, 0]);
});
it('rejects a response for a different space', async () => {
  fixture(true);
  await expect(loadYear('s')).rejects.toThrow();
});
it('leaves an empty year empty', async () => {
  fixture(false, true);
  expect(await loadYear('s')).toMatchObject({
    seconds: 0,
    days: [],
    shared: [],
    personal: [],
  });
});
