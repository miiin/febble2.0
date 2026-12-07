import Link from 'next/link';
import { PageHeader, Section } from '@/components/admin/ui';
import { Button } from '@/components/shadcn/button';
import { cn } from '@/lib/utils';
import { requireAdmin } from '@/lib/admin/guard';
import { getDashboardCounts, getTodo } from '@/lib/admin/queries';
import { addDays, formatShort } from '@/lib/date';

// 관리자 확인(세션)이 먼저라 이동이 서버 응답을 기다린다.
export const instant = false;

/** 홈 Pick 이 비지 않게 확인하는 기간 */
const PICK_WINDOW_DAYS = 14;
/** 할 일마다 보여줄 공연 수 */
const TASK_SHOWN = 5;

export default async function AdminHomePage() {
  const user = await requireAdmin();
  const [counts, todo] = await Promise.all([getDashboardCounts(), getTodo()]);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const pickSoon = todo.upcoming.some((show) => show.isPick && show.isPublished && show.startDate <= addDays(today, PICK_WINDOW_DAYS));
  const showTasks: { label: string; hint: string; shows: typeof todo.upcoming }[] = [
    { label: '공개 대기', hint: 'KOPIS 자동 추가 포함. 공연 목록에서 골라 일괄 공개', shows: todo.upcoming.filter((show) => !show.isPublished) },
    { label: '라인업 연결 없음', hint: '아티스트를 연결해야 팔로우 알림·For you 에 잡혀요', shows: todo.upcoming.filter((show) => !show.hasLineup) },
    { label: '예매처 없음', hint: '', shows: todo.upcoming.filter((show) => !show.hasVendor) },
    { label: '포스터 없음', hint: '', shows: todo.upcoming.filter((show) => !show.hasImage) },
  ].filter((task) => task.shows.length > 0);

  const cards = [
    { href: '/admin/shows', label: '공연', value: counts.shows, sub: counts.unpublished ? `비공개 ${counts.unpublished}` : undefined },
    { href: '/admin/artists', label: '아티스트', value: counts.artists },
    { href: '/admin/shows', label: '다가오는 Pick', value: counts.picks },
    { href: '/admin/reports?tab=user', label: '처리할 제보', value: counts.pending, highlight: counts.pending > 0 },
  ];

  return (
    <>
      <PageHeader title="Admin" />
      <p className="mt-3 text-sm text-muted-foreground">
        {user.name}님, 안녕하세요. 가입자 {counts.users}명.
      </p>
      <ul className="mt-6 grid grid-cols-4 gap-3">
        {cards.map((card) => (
          <li key={card.href}>
            <Link
              href={card.href}
              className={cn(
                'block rounded-lg border bg-background p-4 transition-colors hover:border-foreground',
                card.highlight && 'border-foreground bg-brand-yellow',
              )}
            >
              <span className="text-xs">{card.label}</span>
              <span className="mt-2 block font-display text-4xl">{card.value}</span>
              {card.sub && <span className="text-[11px] text-muted-foreground">{card.sub}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <Section title="할 일" description="끝나지 않은 공연 기준이에요.">
          <ul className="grid gap-4 text-sm">
            {!pickSoon && (
              <li>
                <span className="font-medium">앞으로 {PICK_WINDOW_DAYS}일 안에 공개된 Pick 공연이 없어요.</span>{' '}
                <span className="text-xs text-muted-foreground">공연 편집 화면의 Pick 칸에 코멘트를 달면 홈에 실려요.</span>
              </li>
            )}
            {todo.reports.user > 0 && (
              <li>
                <Link href="/admin/reports?tab=user" className="font-medium underline-offset-2 hover:underline">
                  처리할 사용자 제보 {todo.reports.user}개
                </Link>
              </li>
            )}
            {todo.reports.kopisUnsure > 0 && (
              <li>
                <Link href="/admin/reports?fit=unsure" className="font-medium underline-offset-2 hover:underline">
                  AI 가 ‘애매’로 본 KOPIS 공연 {todo.reports.kopisUnsure}개
                </Link>
              </li>
            )}
            {showTasks.map((task) => (
              <li key={task.label}>
                <p>
                  <span className="font-medium">
                    {task.label} {task.shows.length}개
                  </span>
                  {task.hint && <span className="ml-2 text-xs text-muted-foreground">{task.hint}</span>}
                </p>
                <ul className="mt-1 grid gap-0.5 text-xs">
                  {task.shows.slice(0, TASK_SHOWN).map((show) => (
                    <li key={show.id}>
                      <span className="inline-block w-14 text-muted-foreground">{formatShort(show.startDate)}</span>
                      <Link href={`/admin/shows/${show.id}`} className="underline-offset-2 hover:underline">
                        {show.title}
                      </Link>
                    </li>
                  ))}
                  {task.shows.length > TASK_SHOWN && (
                    <li>
                      <Link href="/admin/shows" className="text-muted-foreground underline-offset-2 hover:underline">
                        외 {task.shows.length - TASK_SHOWN}개는 공연 목록에서
                      </Link>
                    </li>
                  )}
                </ul>
              </li>
            ))}
            {pickSoon && showTasks.length === 0 && todo.reports.user === 0 && todo.reports.kopisUnsure === 0 && (
              <li className="text-muted-foreground">지금은 할 일이 없어요.</li>
            )}
          </ul>
        </Section>
      </div>
      <div className="mt-8 flex gap-2">
        <Button asChild variant="outline">
          <Link href="/admin/shows/new">+ 공연 추가</Link>
        </Button>
      </div>
    </>
  );
}
