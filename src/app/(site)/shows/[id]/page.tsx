import { cloneElement, Suspense } from 'react';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import AddShowToCalendar from '@/components/calendar/AddShowToCalendar';
import Lineup from '@/components/show/Lineup';
import ShowActionBar from '@/components/show/ShowActionBar';
import ShowNotice from '@/components/show/ShowNotice';
import Timetable from '@/components/show/Timetable';
import SectionTitle from '@/components/ui/SectionTitle';
import Thumb from '@/components/ui/Thumb';
import { getArtist, getShow, getShows } from '@/lib/catalog';
import { formatRange, formatShort } from '@/lib/date';
import { getToday } from '@/lib/today';
import { getCurrentUser, getPickedSlotIds } from '@/lib/user';
import { CATEGORY_LABEL, DEFAULT_TIME_ZONE, getTicketStatus } from '@/mocks/shows';

export async function generateStaticParams() {
  return (await getShows()).map((show) => ({ id: show.id }));
}

export default function ShowPage({ params }: PageProps<'/shows/[id]'>) {
  // cacheComponents: params 는 Suspense 안에서 await 한다.
  return (
    <Suspense>
      {params.then(({ id }) => (
        <ShowDetail id={id} />
      ))}
    </Suspense>
  );
}

async function ShowDetail({ id }: { id: string }) {
  const show = await getShow(id);
  if (!show) notFound();

  const lineup = (await Promise.all(show.artistIds.map(getArtist))).filter((artist) => artist !== undefined);

  const info = [
    { label: '일시', value: formatRange(show.startDate, show.endDate) },
    { label: '장소', value: show.venue },
    { label: '티켓 오픈', value: show.ticketOpenAt && `${formatShort(show.ticketOpenAt.slice(0, 10))} ${show.ticketOpenAt.slice(11)}` },
    { label: '가격', value: show.price },
    { label: '공연 시간', value: show.details?.runtime },
    { label: '관람 연령', value: show.details?.age },
  ].filter((row) => row.value);

  const timetable = show.timetable && (
    <Timetable
      showId={show.id}
      title={show.title}
      venue={show.venue}
      timeZone={show.timeZone ?? DEFAULT_TIME_ZONE}
      stages={show.timetable.stages}
      slots={show.timetable.slots}
      artists={lineup}
    />
  );

  return (
    <main>
      <div className="px-4 pt-6">
        {/* 포스터는 세로로 긴 경우가 많아 자르지 않고 원래 비율 그대로 보여준다. */}
        {show.image ? (
          <Image src={show.image} alt={show.title} width={0} height={0} sizes="480px" priority className="h-auto w-full" />
        ) : (
          <Thumb alt={show.title} className="aspect-[3/4] w-full" />
        )}
        <span className="mt-4 inline-block font-plex text-xs italic">{CATEGORY_LABEL[show.category]}</span>
        <h1 className="mt-1 font-display text-[28px] leading-tight tracking-[-0.02em]">{show.title}</h1>
        {show.description && <p className="mt-3 text-sm leading-relaxed tracking-[-0.04em] whitespace-pre-line">{show.description}</p>}
        {show.pickComment && (
          // 아래 선은 바로 이어지는 정보표(일시)의 위 선이 맡는다 (선이 두 줄로 겹치지 않게).
          <div className="mt-4 border-t border-black pt-3">
            <p className="flex items-baseline">
              <span className="font-display text-sm font-medium tracking-[-0.02em]">Febble</span>
              <span className="font-serif text-base">Pick</span>
            </p>
            <p className="mt-1 text-sm leading-relaxed tracking-[-0.04em] whitespace-pre-line">{show.pickComment}</p>
          </div>
        )}

        <dl className="mt-5 border-t border-black text-sm">
          {info.map((row) => (
            <div key={row.label} className="flex gap-4 border-b border-black py-2.5">
              <dt className="w-16 shrink-0 text-xs leading-5">{row.label}</dt>
              <dd className="tracking-[-0.04em]">{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 flex justify-end">
          <AddShowToCalendar
            id={show.id}
            title={show.title}
            venue={show.venue}
            startDate={show.startDate}
            endDate={show.endDate}
            startTime={show.startTime}
            timeZone={show.timeZone}
          />
        </div>
      </div>

      <section className="mt-10 px-4">
        <SectionTitle title="Lineup" />
        <Lineup artists={lineup} />
      </section>

      {show.category === 'festival' && (
        <section id="timetable" className="mt-10 scroll-mt-16 px-4">
          <SectionTitle title="Timetable" sub={show.timetable ? '눌러서 미리 듣고, 하트로 담아보세요' : undefined} />
          <div className="mt-3">
            {show.timetable ? (
              <Suspense fallback={timetable}>
                <PickedTimetable showId={show.id}>{timetable!}</PickedTimetable>
              </Suspense>
            ) : (
              <p className="border border-black px-3 py-6 text-center text-sm">시간표는 공개되는 대로 알려드릴게요.</p>
            )}
          </div>
        </section>
      )}

      <ShowNotice show={show} />

      <ShowActionBar
        showId={show.id}
        status={getTicketStatus(show, await getToday())}
        vendors={show.ticketVendors}
        ticketOpenAt={show.ticketOpenAt}
        hasTimetable={!!show.timetable}
      />
    </main>
  );
}

// 로그인했으면 담아둔 무대를 채운 타임테이블로 바꿔 그린다.
async function PickedTimetable({ showId, children }: { showId: string; children: React.ReactElement<{ initialPicked?: string[] }> }) {
  const user = await getCurrentUser();
  const picked = user && (await getPickedSlotIds(user.id))[showId];
  return picked ? cloneElement(children, { initialPicked: picked }) : children;
}
