import Image from 'next/image';
import Link from 'next/link';
import PickView, { upcomingPicks } from '@/components/pick/PickView';
import { getCatalog } from '@/lib/catalog';
import { getToday } from '@/lib/today';

const LIMIT = 5;

// 홈 Pick: 끝나지 않은 Pick 공연을 가까운 날짜순으로 LIMIT 개. 없으면 섹션을 그리지 않는다.
export default async function PickSection() {
  const [{ shows }, today] = await Promise.all([getCatalog(), getToday()]);
  const picks = upcomingPicks(shows, today);
  if (picks.length === 0) return null;

  return (
    <section className="pt-8">
      <PickView shows={picks.slice(0, LIMIT)} today={today} />

      {picks.length > LIMIT && (
        <Link href="/pick" className="flex items-center justify-between px-4 py-3 text-xs">
          Pick 공연 {picks.length}개 모두 보기
          <Image src="/images/icon/arrow.svg" alt="" width={14} height={9} />
        </Link>
      )}
    </section>
  );
}
