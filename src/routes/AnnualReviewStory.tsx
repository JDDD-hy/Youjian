import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatDuration } from '../lib/format';
import type { Year } from './yearbook';
import { AchievementJar } from './AchievementJar';
function pages(y: Year, replay: () => void) {
  const monthly = y.months.slice(-6);
  const peak = Math.max(1, ...monthly);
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
          <p className="birth-line">
            2026 年 7 月 27 日，友间诞生。
            <br />7 月 30 日，第一个空间亮起了灯。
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
            {monthly.map((v, i) => (
              <div key={i} title={formatDuration(v)}>
                <i
                  style={{
                    animationDelay: 0.32 + i * 0.045 + 's',
                    height: Math.max(1, (v / peak) * 100),
                  }}
                />
                <small>{i + 7}月</small>
              </div>
            ))}
          </div>
          <p>{monthly.indexOf(peak) + 7} 月，你在这里留下了最长的专注时间。</p>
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
            {Array.from({ length: 184 }, (_, i) => (
              <i
                key={i}
                style={{ animationDelay: 0.25 + i * 0.003 + 's' }}
                className={dates.has(Date.UTC(2026, 6, i + 1)) ? 'lit' : ''}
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
          <h3>
            {personal ? '你解锁了' : '你们一起解锁了'} {items.length} 类成就
          </h3>
          <AchievementJar items={items} timezone={y.timezone} />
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
export function AnnualReviewStory({
  onReplay,
  year,
}: {
  onReplay: () => void;
  year: Year;
}) {
  const book = pages(year, onReplay);
  const chapters = book.map((p) => p.title);
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState('next');
  const [previous, setPrevious] = useState<number | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  function navigate(next: number) {
    if (next < 0 || next >= chapters.length || next === page) return;
    setPrevious(page);
    setDirection(next > page ? 'next' : 'back');
    setPage(next);
    heading.current?.focus({ preventScroll: true });
  }

  function content(index: number) {
    return book[index]?.body;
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
        <span>{year.space}</span>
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
        2026-07-01 至 {year.end} · {year.timezone}
      </p>
    </section>
  );
}
