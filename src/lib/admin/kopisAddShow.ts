// KOPIS 제보 하나를 공연으로 만든다. 어드민 일괄 추가와, AI 가 '대상'으로 본 공연을 비공개로 만들어 두는 크론이 같이 쓴다.
// AI 는 쓰지 않고 KOPIS 정보를 규칙으로 옮긴다 (라인업은 등록된 아티스트만 연결). 서버에서만 쓴다.
import 'server-only';
import { and, asc, eq, gte, sql } from 'drizzle-orm';
import { db } from '@/db';
import { reports } from '@/db/schema';
import { matchCast } from '@/lib/admin/kopisCast';
import { kopisBaseDraft, kopisVenue } from '@/lib/admin/kopisDraft';
import { listArtistOptions } from '@/lib/admin/queries';
import { copyRemoteImage } from '@/lib/admin/remoteImage';
import { writeShow } from '@/lib/admin/showWrite';
import { getKopisShow } from '@/lib/kopis';

type ArtistOption = Parameters<typeof matchCast>[2][number];

/** 만들면 제보를 '추가함'으로 바꾼다. 실패하면 이유를 돌려준다. */
export async function addKopisShow(report: typeof reports.$inferSelect, artists: ArtistOption[], publish: boolean) {
  const externalId = report.externalId ?? '';
  const kopis = await getKopisShow(externalId).catch(() => undefined);

  // 상세를 받지 못하면 가져올 때 저장한 목록 정보(이름·날짜·공연장)로 만든다.
  let draft;
  if (kopis) {
    draft = kopisBaseDraft(kopis);
  } else {
    const [startDate, endDate = startDate] = (report.date ?? '').split(' ~ ');
    const venue = report.venue?.match(/^(.*) \(([^()]*)\)$/); // "롤링홀 (서울특별시)"
    draft = {
      title: report.title,
      category: 'indie' as const,
      startDate,
      endDate,
      startTime: null,
      venue: venue ? kopisVenue(venue[1], venue[2]) : report.venue,
      timeZone: 'Asia/Seoul',
      price: null,
      ticketVendors: [],
    };
  }

  const result = await writeShow(null, {
    id: `kopis-${externalId.toLowerCase()}`,
    category: draft.category ?? 'indie',
    title: draft.title ?? report.title,
    startDate: draft.startDate ?? '',
    endDate: draft.endDate ?? draft.startDate ?? '',
    startTime: draft.startTime ?? '',
    timeZone: 'Asia/Seoul',
    venue: draft.venue ?? '',
    image: (await copyPoster(kopis?.poster ?? report.poster)) ?? '',
    description: '',
    price: draft.price ?? '',
    ticketOpenAt: '',
    soldOut: false,
    isPublished: publish,
    // 출연진 순서대로, 그다음 공연 이름에 나온 아티스트
    artistIds: matchCast(kopis?.cast ?? report.cast, report.title, artists).artistIds,
    vendors: draft.ticketVendors.flatMap((vendor) => (vendor.url && /^https?:\/\//.test(vendor.url) ? [{ name: vendor.name, url: vendor.url }] : [])),
    stages: [],
    slots: [],
    kopisId: externalId,
    pickComment: '',
    details: {}, // 공연 안내는 필요한 공연에만 어드민이 직접 넣는다
  });
  if (result.error) return result.error;
  await db.update(reports).set({ status: 'added' }).where(eq(reports.id, report.id));
}

/** KOPIS 포스터를 R2 로 복사한다. 실패하면 포스터 없이 만든다. */
const copyPoster = async (url: string | null | undefined) => (url ? copyRemoteImage(url) : undefined);

/**
 * AI 가 '대상'으로 본 처리 전 공연을 날짜순으로 비공개 공연으로 만든다. deadline(ms 시각)이 지나면 멈추고 나머지는 다음 크론이 한다.
 * 실패한 공연은 '애매'로 바꿔 이유를 남긴다 (매번 같은 공연에서 막히지 않게, 어드민이 제보 화면에서 직접 처리).
 */
export async function autoAddFitShows(deadline: number) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const [rows, artists] = await Promise.all([
    db
      .select()
      .from(reports)
      .where(
        and(
          eq(reports.source, 'kopis'),
          eq(reports.status, 'pending'),
          eq(reports.fit, 'fit'),
          // date 는 'YYYY-MM-DD' 또는 'YYYY-MM-DD ~ YYYY-MM-DD'. 끝나는 날이 지난 공연은 만들지 않는다.
          gte(sql`right(${reports.date}, 10)`, today),
        ),
      )
      .orderBy(asc(reports.date)),
    listArtistOptions(),
  ]);

  let added = 0;
  let failed = 0;
  for (const report of rows) {
    if (Date.now() > deadline) break;
    const error = await addKopisShow(report, artists, false);
    if (error) {
      failed++;
      await db
        .update(reports)
        .set({ fit: 'unsure', fitReason: `자동 추가 실패: ${error}`.slice(0, 100) })
        .where(eq(reports.id, report.id));
    } else added++;
  }
  return { added, failed, remaining: rows.length - added - failed };
}
