import { rpc } from '../lib/api';
import { assertRouteSpace } from '../lib/spaceBoundary';
import { isoDateInTimezone } from '../lib/format';
import { parseAchievementListResponse } from '../domain/achievementContract';
import type { HomeSnapshot, StatsSummary, Achievement } from '../domain/types';

export type Year = Awaited<ReturnType<typeof loadYear>>;
export async function loadYear(spaceId: string) {
  const args = { space_id: spaceId };
  const {
    data: { space, me },
    serverNow,
  } = await rpc<HomeSnapshot>('get_home_snapshot', args);
  assertRouteSpace(spaceId, space.id, 'annual_home');
  const date = (at: string) =>
    isoDateInTimezone(me.profile_timezone, new Date(at));
  const today = date(serverNow);
  const end = today > '2026-12-31' ? '2026-12-31' : today;
  async function awards(personal: boolean) {
    let cursor: string | null = null;
    const items = new Map<string, Achievement>();
    do {
      const result = await rpc<unknown>(
        personal ? 'list_personal_achievements' : 'list_achievements',
        { ...args, limit: 30, cursor },
      );
      const page = parseAchievementListResponse(result.data);
      assertRouteSpace(spaceId, page.space_id, 'annual_awards');
      for (const a of page.items) {
        const day = date(a.earned_at);
        if (day < '2026-07-01' || day > end || a.is_unlock === false) continue;
        if (
          !personal &&
          !a.participants?.some((p) => p.member_id === me.member_id)
        )
          continue;
        items.set(a.card_key ?? a.achievement_type, a);
      }
      cursor = page.next_cursor;
    } while (cursor);
    return [...items.values()].sort(
      (a, b) => Date.parse(b.earned_at) - Date.parse(a.earned_at),
    );
  }
  async function month(m: number) {
    const anchor = '2026-' + String(m).padStart(2, '0') + '-01';
    const { data } = await rpc<StatsSummary>('get_stats_summary', {
      ...args,
      view: 'mine',
      period: 'monthly',
      anchor_local_date: anchor,
    });
    assertRouteSpace(spaceId, data.space_id, 'annual_stats');
    if (
      data.view !== 'mine' ||
      data.period !== 'monthly' ||
      data.anchor_local_date !== anchor ||
      data.timezone !== me.profile_timezone
    )
      throw Error('Unexpected statistics period');
    return data;
  }
  const [personal, shared] = await Promise.all([awards(true), awards(false)]);
  const months: StatsSummary[] = [];
  const count = Number(end.slice(5, 7));
  for (let i = 7; i <= count; i += 3) {
    months.push(
      ...(await Promise.all(
        Array.from({ length: Math.min(3, count - i + 1) }, (_, j) =>
          month(i + j),
        ),
      )),
    );
  }
  const days = months
    .flatMap((m) => m.days)
    .filter(
      (d) =>
        d.credited_focus_seconds > 0 &&
        d.local_date >= '2026-07-01' &&
        d.local_date <= end,
    );
  return {
    name: me.display_name,
    space: space.name,
    end,
    timezone: me.profile_timezone,
    personal,
    shared,
    days,
    months: months.map((m) => m.credited_focus_seconds),
    seconds: months.reduce((s, m) => s + m.credited_focus_seconds, 0),
  };
}
