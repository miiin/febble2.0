import Link from 'next/link';
import PickView, { upcomingPicks } from '@/components/pick/PickView';
import Thumb from '@/components/ui/Thumb';
import { getCatalog } from '@/lib/catalog';
import { formatRange } from '@/lib/date';
import { getToday } from '@/lib/today';

// 다가오는 Pick 공연 전부와, 끝난 Pick 공연(최근순).
export default async function PickPage() {
  const [{ shows }, today] = await Promise.all([getCatalog(), getToday()]);
  const upcoming = upcomingPicks(shows, today);
  const past = shows.filter((show) => show.pickComment && show.endDate < today).sort((a, b) => b.startDate.localeCompare(a.startDate));

  return (
    <main className="pt-8 pb-14">
      {upcoming.length > 0 ? (
        <PickView shows={upcoming} today={today} />
      ) : (
        <div className="px-4">
          <h1 className="flex items-baseline">
            <span className="font-display text-[29px] font-medium tracking-[-0.02em]">Febble</span>
            <span className="font-serif text-[32px]">Pick</span>
          </h1>
          <p className="mt-1 text-sm tracking-[-0.04em]">다가오는 Pick 공연이 아직 없어요.</p>
        </div>
      )}

      {past.length > 0 && (
        <section className="mt-12">
          <h2 className="px-4 font-serif text-2xl">Past picks</h2>
          <ol className="mt-3 border-t-2 border-black">
            {past.map((show) => (
              <li key={show.id} className="border-b border-black">
                <Link href={`/shows/${show.id}`} className="flex items-center gap-3 px-4 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg leading-tight font-medium tracking-[-0.04em]">{show.title}</p>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug tracking-[-0.04em]">{show.pickComment}</p>
                    <p className="mt-1.5 text-xs">
                      {formatRange(show.startDate, show.endDate)} · {show.venue}
                    </p>
                  </div>
                  <Thumb src={show.image} alt={show.title} className="size-18" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
