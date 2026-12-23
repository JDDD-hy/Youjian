import { OrbitSky } from './OrbitSky';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { AnnualReviewStory } from './AnnualReviewStory';
import annualReviewStyles from './AnnualReviewPage.css?url';
import {
  annualReviewDataSchema,
  type AnnualReviewData,
} from './annualReviewData';

import { useParams } from 'react-router-dom';
import { loadYear, type Year } from './yearbook';
export function AnnualReviewPage() {
  const { spaceId } = useParams();
  return <Review key={spaceId} spaceId={spaceId} />;
}
function Review({ spaceId }: { spaceId?: string }) {
  const [year, setYear] = useState<Year | undefined>(() => {
    if (
      !import.meta.env.DEV ||
      spaceId ||
      new URLSearchParams(location.search).get('source') !== 'book'
    )
      return;
    const days = Array.from({ length: 365 }, (_, i) => ({
      local_date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
      credited_focus_seconds: 600 * ((i % 31) + 1),
      checkin_completed: i % 31 >= 5,
    })).filter((_, i) => i % 7 < 3 && i < 355);
    const months = Array.from({ length: 12 }, (_, i) =>
      days
        .filter((d) => Number(d.local_date.slice(5, 7)) === i + 1)
        .reduce((v, d) => v + d.credited_focus_seconds, 0),
    );
    return {
      name: '演示成员',
      space: '模拟空间',
      timezone: 'Asia/Shanghai',
      end: '2026-12-23',
      personal: [
        {
          achievement_id: 'sample',
          achievement_type: 'promise_keeper',
          attained_stage: 3,
          earned_at: '2026-06-07T12:00:00Z',
        },
      ],
      shared: [
        {
          achievement_id: 'sample-three',
          achievement_type: 'fellow_travelers',
          attained_stage: 1,
          earned_at: '2026-10-18T12:00:00Z',
          participants: ['演示成员', '小林', '阿澈'].map((display_name) => ({
            display_name,
            member_id: display_name,
            participation_days: 1,
          })),
        },
      ],
      days,
      months,
      seconds: months.reduce((a, b) => a + b, 0),
    };
  });

  const [lit, setLit] = useState(false);
  const [pull, setPull] = useState(0);
  const start = useRef<{ id: number; y: number } | null>(null);
  const distance = useRef(0);
  const dragged = useRef(false);
  const localSnapshot =
    !spaceId &&
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('source') === 'local';
  const [data, setData] = useState<AnnualReviewData>();
  const [dataError, setDataError] = useState(false);
  useEffect(() => {
    if (spaceId) {
      let active = true;
      loadYear(spaceId)
        .then((value) => {
          if (active) setYear(value);
        })
        .catch(() => {
          if (active) setDataError(true);
        });
      return () => {
        active = false;
      };
    }
    if (!localSnapshot) return;
    const controller = new AbortController();
    fetch('/__local/annual-review', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Snapshot unavailable');
        return annualReviewDataSchema.parse(await response.json());
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setDataError(true);
      });
    return () => controller.abort();
  }, [localSnapshot, spaceId]);

  function finish(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    if (start.current?.id !== event.pointerId) return;
    if (!cancelled && distance.current >= 30) setLit((value) => !value);
    dragged.current = cancelled || distance.current > 5;
    start.current = null;
    distance.current = 0;
    setPull(0);
  }

  return (
    <main className={`annual-review${lit ? ' annual-review--lit' : ''}`}>
      <OrbitSky lit={lit} />
      <link rel="stylesheet" href={annualReviewStyles} />
      <header className="annual-review__header">
        <a
          href={
            import.meta.env.BASE_URL +
            (spaceId ? 'space/' + encodeURIComponent(spaceId) : '')
          }
          aria-label="返回友间首页"
        >
          友间<span> / ANNUAL REVIEW</span>
        </a>
        <span>
          {data
            ? `${data.spaceName} / ${data.displayName} · 2026 阶段回顾`
            : '2026 年度回顾'}
        </span>
      </header>
      <div className="annual-review__scene">
        <div className="annual-review__intro" aria-hidden={lit}>
          <p className="annual-review__eyebrow">友间 · 年度星轨</p>
          <h1>
            点亮你的
            <br />
            <em>2026</em>
          </h1>
          <p>拉一下灯绳，看看这一年，时间去了哪里。</p>
        </div>
        <div
          className="annual-review__lamp"
          aria-label={lit ? '台灯已点亮' : '台灯尚未点亮'}
        >
          <div
            className="annual-review__halo"
            style={{ opacity: lit ? 1 : 0.18 + Math.min(1, pull / 35) * 0.82 }}
          />
          <div
            className="annual-review__beam"
            style={{ opacity: lit ? 1 : Math.min(1, pull / 35) }}
          />
          <div className="annual-review__desk" />
          <div className="annual-review__shade" />
          <div className="annual-review__stem" />
          <div className="annual-review__base" />
          <svg
            className="annual-review__cord"
            width="70"
            height="210"
            aria-hidden="true"
          >
            <path d={`M 35 0 L 35 ${95 + pull}`} />
          </svg>
          <button
            className="annual-review__handle"
            style={{ transform: `translateY(${pull}px)` }}
            aria-label={lit ? '关闭年终总结灯光' : '点亮年终总结'}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0 || start.current)
                return;
              start.current = { id: event.pointerId, y: event.clientY };
              distance.current = 0;
              dragged.current = false;
              event.currentTarget.setPointerCapture?.(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (start.current?.id !== event.pointerId) return;
              distance.current = Math.min(
                85,
                Math.max(0, event.clientY - start.current.y),
              );
              setPull(distance.current);
            }}
            onPointerUp={(event) => finish(event)}
            onPointerCancel={(event) => finish(event, true)}
            onLostPointerCapture={(event) => finish(event, true)}
            onClick={(event) => {
              if (event.detail === 0 || !dragged.current)
                setLit((value) => !value);
              dragged.current = false;
            }}
          >
            <span />
          </button>
          <p className="annual-review__hint">
            {lit ? '再拉一次，关灯' : '向下拉，点亮这一年'}
          </p>
        </div>
        {lit &&
          ((spaceId && !year) || (localSnapshot && !data) ? (
            <section className="annual-review__memories" role="status">
              <h2>
                {dataError ? '真实数据暂不可用' : '正在整理这一年的记录…'}
              </h2>
              <p>
                {dataError
                  ? '读取失败，请刷新页面重试。'
                  : '正在核对数据格式。'}
              </p>
            </section>
          ) : (
            <AnnualReviewStory
              year={year}
              data={data}
              onReplay={() => setLit(false)}
            />
          ))}
      </div>
      {lit && (
        <div className="annual-review__fireflies" aria-hidden="true">
          {Array.from({ length: 18 }, (_, index) => (
            <i
              key={index}
              style={{
                left: `${(index * 37 + 9) % 100}%`,
                top: `${(index * 23 + 7) % 100}%`,
                animationDelay: `${index * -0.7}s`,
                animationDuration: `${7 + (index % 5)}s`,
              }}
            />
          ))}
        </div>
      )}
      <footer className="annual-review__footer">
        友间 · 留一盏灯，记住这一年
      </footer>
    </main>
  );
}
