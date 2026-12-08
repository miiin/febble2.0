import Link from 'next/link';
import LikeButton from '@/components/ui/LikeButton';
import Thumb from '@/components/ui/Thumb';
import { formatRange } from '@/lib/date';
import type { Show } from '@/mocks/shows';

type Props = {
  /** 날짜순 Pick 공연. 첫 번째(가장 가까운 공연)를 크게 싣는다. */
  shows: Show[];
  today: string;
};

/** 끝나지 않은 Pick 공연, 날짜순 */
export function upcomingPicks(shows: Show[], today: string) {
  return shows.filter((show) => show.pickComment && show.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

// Febble Pick: 에디터가 고른 공연을 그때그때 싣는다. 홈 Pick 섹션과 /pick 이 같이 쓴다.
export default function PickView({ shows, today }: Props) {
  const [main, ...others] = shows.map((show) => ({
    ...show,
    date: formatRange(show.startDate, show.endDate),
    isToday: show.startDate <= today && today <= show.endDate,
  }));
  if (!main) return null;

  return (
    <>
      <div className="px-4">
        <h2 className="flex items-baseline">
          <span className="font-display text-[29px] font-medium tracking-[-0.02em]">Febble</span>
          <span className="font-serif text-[32px]">Pick</span>
        </h2>
        <p className="mt-1 text-sm tracking-[-0.04em]">에디터가 고른 다가오는 공연</p>

        <Link href={`/shows/${main.id}`} className="block">
          <Thumb src={main.image} alt={main.title} className="mt-3 aspect-square w-full" alignTop />
          <h3 className="mt-4 flex items-center gap-1.5 font-display text-[28px] tracking-[-0.02em]">
            {main.title}
            {main.isToday && <TodayBadge />}
          </h3>
        </Link>
        <p className="mt-2 text-sm leading-relaxed tracking-[-0.04em] whitespace-pre-line">{main.pickComment}</p>
        <p className="mt-3 text-xs">
          {main.date} · {main.venue}
        </p>
        <div className="mt-5 flex gap-3">
          <Link
            href={main.ticketVendors[0]?.url ?? '#'}
            className="flex h-11 flex-1 items-center justify-center rounded-lg border border-black bg-brand-yellow text-sm"
          >
            예매하러 가기
          </Link>
          <LikeButton showId={main.id} className="flex size-11 items-center justify-center rounded-full border border-black" />
        </div>
      </div>

      {others.length > 0 && (
        <ol className="mt-8 border-t border-black">
          {others.map((show, index) => (
            <li key={show.id} className="flex gap-3 border-b border-black px-4 py-5">
              <span className="w-7 shrink-0 font-display text-lg leading-tight">{String(index + 2).padStart(2, '0')}</span>
              <Link href={`/shows/${show.id}`} className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-lg leading-tight font-medium tracking-[-0.04em]">
                  {show.title}
                  {show.isToday && <TodayBadge />}
                </h3>
                <p className="mt-2 text-[13px] leading-snug tracking-[-0.04em] whitespace-pre-line">{show.pickComment}</p>
                <p className="mt-2 text-xs">
                  {show.date} · {show.venue}
                </p>
              </Link>
              <div className="relative">
                <Thumb src={show.image} alt={show.title} className="size-18" alignTop />
                <LikeButton showId={show.id} className="absolute top-0.5 right-0.5" />
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function TodayBadge() {
  return <span className="rounded-[50%] border border-black px-2 py-0.5 font-plex text-[9px] font-normal italic">TODAY</span>;
}
