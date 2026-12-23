import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AchievementIcon } from '../components/AchievementIcon';
import {
  achievementCondition,
  achievementTitle,
} from '../domain/achievementTier';
import type { Achievement } from '../domain/types';
import { proposalSentence } from '../lib/goalPreview';
import { categoryLabels, formatDuration } from '../lib/format';
import type { AnnualReviewData } from './annualReviewData';

const simulatedAchievements: Achievement[] = [
  {
    achievement_id: 'demo-personal',
    achievement_type: 'promise_keeper',
    attained_stage: 3,
    earned_at: '2026-06-07T12:00:00Z',
    metadata: { stage_days: 7 },
  },
  {
    achievement_id: 'demo-together',
    achievement_type: 'together_streak',
    attained_stage: 3,
    earned_at: '2026-09-21T12:00:00Z',
    metadata: { days: 7 },
  },
  {
    achievement_id: 'demo-three',
    achievement_type: 'fellow_travelers',
    attained_stage: 1,
    earned_at: '2026-10-18T12:00:00Z',
    metadata: { stage: 3 },
  },
  {
    achievement_id: 'demo-goal',
    achievement_type: 'goal_milestone',
    attained_stage: 2,
    earned_at: '2026-11-02T12:00:00Z',
    metadata: { completed_goal_count: 3 },
  },
];

function achievementCard(item: Achievement) {
  return (
    <div className="review-earned-card" key={item.achievement_id}>
      <div className="review-earned-icon">
        <AchievementIcon item={item} />
      </div>
      <div>
        <strong>{achievementTitle(item)}</strong>
        <p>{achievementCondition(item)}</p>
      </div>
    </div>
  );
}

import type { Year } from './yearbook';
import { isoDateInTimezone } from '../lib/format';
function pages(y: Year, replay: () => void) {
  const peak = Math.max(1, ...y.months);
  const dates = new Set(y.days.map((d) => Date.parse(d.local_date)));
  const best = y.days.reduce<Year['days'][number] | undefined>(
    (a, b) =>
      !a || a.credited_focus_seconds < b.credited_focus_seconds ? b : a,
    undefined,
  );
  const pages = [
    {
      title: '序 · 这一年',
      body: (
        <>
          <p className="review-kicker">
            {y.space} / {y.name}
          </p>
          <h3>{y.days.length ? '还记得这一天吗？' : '从这里翻开新的一页。'}</h3>
          <div className="folio-date">
            {y.days[0]?.local_date.slice(5).replace('-', ' / ') ?? '2026'}
          </div>
          <p>
            {y.days.length
              ? '这是今年在这里，第一次留下专注记录的日子。'
              : '今年在这个空间还没有计入的专注时长。'}
          </p>
        </>
      ),
    },
  ];
  if (best) {
    pages.push({
      title: '01 · 时间',
      body: (
        <>
          <p className="review-kicker">
            在 {y.space} 的 {y.days.length} 个专注日
          </p>
          <h3>这一年，你专注了</h3>
          <div className="folio-date">
            {Math.floor(y.seconds / 3600)}
            <small> 时 </small>
            {Math.floor((y.seconds % 3600) / 60)}
            <small> 分</small>
          </div>
          <p>每个月，时间都留下了刻度。</p>
          <div className="folio-months">
            {y.months.map((v, i) => (
              <div key={i} title={formatDuration(v)}>
                <i
                  style={{
                    animationDelay: 0.32 + i * 0.045 + 's',
                    height: Math.max(1, (v / peak) * 100),
                  }}
                />
                <small>{i + 1}</small>
              </div>
            ))}
          </div>
          <p>{y.months.indexOf(peak) + 1} 月，你在这里留下了最长的专注时间。</p>
        </>
      ),
    });
    pages.push({
      title: '02 · 日历',
      body: (
        <>
          <p className="review-kicker">每一点光，都是一个专注日</p>
          <h3>{best.local_date.slice(5).replace('-', ' 月 ')} 日</h3>
          <p>
            这一天专注了 {formatDuration(best.credited_focus_seconds)}
            ，是今年最长的一天。
          </p>
          <div className="folio-days" aria-hidden>
            {Array.from({ length: 365 }, (_, i) => (
              <i
                key={i}
                style={{ animationDelay: 0.25 + i * 0.003 + 's' }}
                className={dates.has(Date.UTC(2026, 0, i + 1)) ? 'lit' : ''}
              />
            ))}
          </div>
          <p>
            其中有 {y.days.filter((d) => d.checkin_completed).length}{' '}
            天，达到了当天的专注目标。
          </p>
        </>
      ),
    });
  }
  for (const [personal, items] of [
    [true, y.personal],
    [false, y.shared],
  ] as const) {
    if (!items.length) continue;
    pages.push({
      title: personal ? '个人成就' : '共同成就',
      body: (
        <>
          <p className="review-kicker">
            {personal ? '账号 · 个人成就' : y.space + ' · 共同成就'}/
            最近的解锁记录
          </p>
          <h3>
            {personal ? '你解锁了' : '你们一起解锁了'} {items.length} 类成就
          </h3>
          <div className="review-earned-list">
            {items.slice(0, 3).map((a) => (
              <div key={a.achievement_id}>
                {achievementCard(a)}
                <p className="review-participant-note">
                  {isoDateInTimezone(y.timezone, new Date(a.earned_at))}
                  {!personal &&
                    a.participants?.map((p) => p.display_name).join('、')}
                </p>
              </div>
            ))}
          </div>
        </>
      ),
    });
  }
  pages.push({
    title: '尾声 · 2027',
    body: (
      <>
        <p className="review-kicker">致 {y.name}</p>
        <h3>明年，灯还在这里。</h3>
        <div className="folio-date">2027</div>
        <p>愿你有时间，做自己想做的事。</p>
        <button className="annual-review__replay" onClick={replay}>
          合上手记，重新点灯 ↻
        </button>
      </>
    ),
  });
  return pages;
}
const demoChapters = [
  '序 · 点亮',
  '我的投入',
  '我的节奏',
  '个人成就',
  '共同目标',
  '共同成就',
  '尾声 · 留灯',
];
const months = [12, 18, 25, 22, 36, 30, 16, 24, 42, 32, 38, 25];

export function AnnualReviewStory({
  onReplay,
  year,
  data,
}: {
  onReplay: () => void;
  year?: Year;
  data?: AnnualReviewData;
}) {
  const book = year ? pages(year, onReplay) : undefined;
  const chapters = book?.map((p) => p.title) ?? demoChapters;
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState('next');
  const [previous, setPrevious] = useState<number | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const timezone = data?.timezone ?? 'Asia/Shanghai';
  const dateLabel = (value: string) =>
    new Intl.DateTimeFormat('zh-CN', {
      timeZone: timezone,
      month: 'long',
      day: 'numeric',
    }).format(new Date(value));
  const joined = new Date(data?.joinedAt ?? '2026-01-12T00:00:00Z');
  const joinedMonth = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    month: 'short',
  })
    .format(joined)
    .toUpperCase();
  const joinedDay = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    day: 'numeric',
  }).format(joined);
  const totalSeconds = data?.seconds ?? 320 * 3600;
  const monthValues =
    data?.months ??
    months.map((hours, index) => ({ month: index + 1, seconds: hours * 3600 }));
  const peakMonth = monthValues.reduce(
    (best, current) => (current.seconds > best.seconds ? current : best),
    { month: 1, seconds: 0 },
  );
  const categories = data?.categories ?? [
    { category: 'study' as const, seconds: 192 * 3600 },
    { category: 'work' as const, seconds: 80 * 3600 },
    { category: 'reading' as const, seconds: 48 * 3600 },
  ];
  const categoryTotal = categories.reduce((sum, item) => sum + item.seconds, 0);
  const personal = data?.personalHighlight ?? simulatedAchievements[0]!;
  const shared = data?.sharedHighlights ?? simulatedAchievements.slice(1);
  const goal = data?.goal ?? {
    type: 'group_total_minutes',
    period: 'weekly',
    target: 600,
    proposedAt: '2026-10-26T00:00:00Z',
    approvedAt: '2026-10-26T01:00:00Z',
    startsAt: '2026-10-26T16:00:00Z',
    completedAt: '2026-11-02T00:00:00Z',
  };

  function navigate(next: number) {
    if (next < 0 || next >= chapters.length || next === page) return;
    setPrevious(page);
    setDirection(next > page ? 'next' : 'back');
    setPage(next);
    heading.current?.focus({ preventScroll: true });
  }

  function content(index: number) {
    if (book) return book[index]?.body;
    switch (index) {
      case 0:
        return (
          <>
            <span className="annual-review__year">2026</span>
            <h3>
              这一年的故事，
              <br />
              从一盏灯开始。
            </h3>
            <p>
              {dateLabel(joined.toISOString())}，你加入了
              {data?.spaceName ?? '友间'}。
              <br />
              从那以后，这个小小的空间，
              <br />
              留下了你和朋友们的许多个日常。
            </p>
            <div className="review-first-day">
              <span>{joinedMonth}</span>
              <strong>{joinedDay}</strong>
              <span>
                {data
                  ? `${data.displayName} · 加入空间`
                  : '第一盏灯 · 第一次开始'}
              </span>
            </div>
            <p className="review-whisper">先看看，你为自己留下的时间。</p>
          </>
        );
      case 1:
        return (
          <>
            <p className="review-kicker">属于自己的时间</p>
            <h3>
              一次次开始，
              <br />
              慢慢有了分量。
            </h3>
            <div className="review-number">
              <strong>{Math.floor(totalSeconds / 3600)}</strong>
              <span>
                小时专注
                {data
                  ? ` · ${Math.floor((totalSeconds % 3600) / 60)} 分 ${totalSeconds % 60} 秒`
                  : ''}
              </span>
            </div>
            <div className="review-pair">
              <p>
                <b>{data?.sessions ?? 186}</b>次已完成专注
              </p>
              <p>
                <b>{data?.activeDays ?? 128}</b>个留下记录的日子
              </p>
            </div>
            <div className="review-categories">
              {categories.map(({ category, seconds }) => (
                <div key={category}>
                  <span>{categoryLabels[category]}</span>
                  <div>
                    <i
                      style={{
                        width: `${categoryTotal ? (seconds / categoryTotal) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <small>{formatDuration(seconds)}</small>
                </div>
              ))}
            </div>
            <p className="review-whisper">这些时间，落在了一年的哪些日子里？</p>
          </>
        );
      case 2:
        return (
          <>
            <p className="review-kicker">时间的形状</p>
            <h3>
              {peakMonth.month}月，是灯亮得
              <br />
              最久的一个月。
            </h3>
            <div
              className="review-months"
              aria-label={`每月专注时长，${peakMonth.month}月最多，${formatDuration(peakMonth.seconds)}`}
            >
              {monthValues.map(({ month, seconds }) => (
                <div
                  key={month}
                  className={month === peakMonth.month ? 'is-peak' : ''}
                >
                  <span>{Math.round(seconds / 3600)}</span>
                  <i
                    style={{
                      height: `${peakMonth.seconds ? (seconds / peakMonth.seconds) * 105 : 0}px`,
                    }}
                  />
                  <small>{month}</small>
                </div>
              ))}
            </div>
            <p className="review-detail">
              <b>
                {data
                  ? `${String(data.peakHour).padStart(2, '0')}:00 — ${String((data.peakHour + 1) % 24).padStart(2, '0')}:00`
                  : '21:00 — 23:00'}
              </b>
              <br />
              是你最常开始专注的时段。
            </p>
            <p className="review-whisper">有些坚持，已经变成了成就。</p>
          </>
        );
      case 3:
        return (
          <>
            <p className="review-kicker">我的每日专注目标</p>
            <h3>
              连续七天，
              <br />
              兑现给自己的约定。
            </h3>
            <p className="review-detail">
              {dateLabel(personal.earned_at)}，你解锁了「
              {achievementTitle(personal)}」。
              <br />
              {data
                ? `账号累计解锁 ${data.personalCount} 类个人成就；空间内有 ${data.goalDays} 天达到个人目标。`
                : '完成当天锁定的个人专注目标，连续七天达标。'}
            </p>
            {achievementCard(personal)}
            <div className="review-goal-days" aria-label="连续七天完成个人目标">
              {Array.from({ length: 7 }, (_, day) => (
                <span key={day}>
                  ✓<small>{day + 1}</small>
                </span>
              ))}
            </div>
            <p className="review-whisper">
              自己的约定之外，还有一起定下的目标。
            </p>
          </>
        );
      case 4:
        return (
          <>
            <p className="review-kicker">提案 · 投票 · 一起完成</p>
            <h3>
              共同目标，
              <br />
              从全员通过到完成。
            </h3>
            <div className="review-number">
              <strong>{data?.completedGoals ?? 3}</strong>
              <span>个已完成的共同目标</span>
            </div>
            <ol className="review-timeline">
              <li>
                <time>{dateLabel(goal.proposedAt)} · 目标提案</time>
                <p>{proposalSentence(goal.type, goal.period, goal.target)}</p>
              </li>
              <li>
                <time>{dateLabel(goal.approvedAt)} · 提案通过</time>
                <p>{dateLabel(goal.startsAt)}起，目标进入执行周期。</p>
              </li>
              <li>
                <time>{dateLabel(goal.completedAt)} · 目标完成</time>
                <p>共同目标已达成。</p>
                <span>
                  {data
                    ? `另有 ${data.failedGoals} 个参与目标未完成。`
                    : '这是模拟记录中的第 3 个已完成共同目标。'}
                </span>
              </li>
            </ol>
            <p className="review-whisper">完成的目标，也进入了共同成就记录。</p>
          </>
        );
      case 5:
        return (
          <>
            <p className="review-kicker">共同成就 · 解锁片段</p>
            <h3>
              有些成就，
              <br />
              写着你们的名字。
            </h3>
            <div className="review-earned-list">
              {shared.map((item) => (
                <div key={item.achievement_id}>
                  {achievementCard(item)}
                  {data && (
                    <p className="review-participant-note">
                      {dateLabel(item.earned_at)} ·{' '}
                      {item.participants
                        ?.map((person) => person.display_name)
                        .join('、') ?? '参与记录暂缺'}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <p className="review-detail">
              {data
                ? '仅展示有本人参与记录的首次解锁片段，未把重复事件当成新成就。'
                : '「三人成行」模拟参与成员：你、小林、阿澈。'}
            </p>
            <p className="review-whisper">
              把个人的坚持和共同的成就，收进最后一页。
            </p>
          </>
        );
      default:
        return (
          <>
            <p className="review-kicker">写给这一年，也写给下一年</p>
            <h3>
              灯可以暂时熄灭，
              <br />
              留下的时光不会。
            </h3>
            <div className="review-postcard">
              <span>友间 / 2026</span>
              <p>
                {Math.floor(totalSeconds / 3600)} 小时，留给自己。
                <br />
                {data?.completedGoals ?? 3} 个共同目标，一起完成。
              </p>
              <div className="review-tiny-lamps" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <small>明年，仍有一盏灯。</small>
            </div>
            <p>
              记住每一次开始，也记住共同解锁的成就。
              <br />
              这一年的故事，就先收在这里。
            </p>
            <button className="annual-review__replay" onClick={onReplay}>
              合上回顾，重新点灯 ↻
            </button>
          </>
        );
    }
  }

  return (
    <section
      className="annual-review__memories review-story"
      aria-label="年度回顾"
      onKeyDown={(event) => {
        if (
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.target instanceof HTMLInputElement
        )
          return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          navigate(page + (event.key === 'ArrowRight' ? 1 : -1));
        }
      }}
      onTouchStart={(event) => {
        const point = event.touches[0];
        if (!point || event.touches.length !== 1) {
          touch.current = null;
          return;
        }
        touch.current = {
          x: point.clientX,
          y: point.clientY,
        };
      }}
      onTouchEnd={(event) => {
        const point = event.changedTouches[0];
        if (!touch.current || !point) return;
        const dx = point.clientX - touch.current.x;
        const dy = point.clientY - touch.current.y;
        if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5)
          navigate(page + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
    >
      <div className="review-story__top">
        <h2 ref={heading} tabIndex={-1}>
          {chapters[page]}
        </h2>
        <span>{year ? year.space : data ? '本地真实快照' : '模拟数据'}</span>
      </div>
      <div className={`review-story__stage review-story__stage--${direction}`}>
        {previous !== null && (
          <div
            key={`out-${previous}-${page}`}
            className="review-story__out"
            aria-hidden="true"
            inert
            onAnimationEnd={() => setPrevious(null)}
          >
            {content(previous)}
          </div>
        )}
        <div key={page} className="review-story__in">
          {content(page)}
        </div>
      </div>
      <nav className="review-navigation" aria-label="年度回顾章节">
        <div>
          {chapters.map((name, index) => (
            <button
              key={name}
              aria-label={`第 ${index + 1} 页：${name}`}
              aria-current={page === index ? 'step' : undefined}
              onClick={() => navigate(index)}
            >
              <span />
            </button>
          ))}
        </div>
      </nav>
      {createPortal(
        <nav className="review-edge-navigation" aria-label="年度回顾翻页">
          <button
            aria-label="上一页"
            disabled={page === 0}
            onClick={() => navigate(page - 1)}
          >
            ←<span>上一页</span>
          </button>
          <button
            aria-label="下一页"
            disabled={page === chapters.length - 1}
            onClick={() => navigate(page + 1)}
          >
            →<span>下一页</span>
          </button>
        </nav>,
        document.body,
      )}
      <p className="review-page-label" aria-live="polite">
        {String(page + 1).padStart(2, '0')} /{' '}
        {String(chapters.length).padStart(2, '0')} ·{' '}
        {page === chapters.length - 1
          ? '故事暂告一段落'
          : '点击箭头，或左右滑动翻页'}
      </p>
      <p className="annual-review__notice">
        {year
          ? '截至 ' + year.end + ' · ' + year.timezone
          : data
            ? `${data.displayName} / ${data.spaceName} · 截至 ${dateLabel(data.asOf)} · ${timezone}。专注按空间统计，个人成就按账号统计；非实时连接。`
            : '人物、日期与数量为模拟数据；功能与成就定义来自现有友间。'}
      </p>
    </section>
  );
}
