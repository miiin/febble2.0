// 매일 KOPIS 크론(가져오기·AI 판정) 한 시간 뒤에, AI 가 '대상'으로 본 공연을 비공개 공연으로 만들어 둔다 (vercel.json crons).
// 운영자는 어드민 공연 목록에서 확인하고 일괄 공개만 한다. Vercel 이 CRON_SECRET 을 붙여 부른다.
import { revalidatePath } from 'next/cache';
import { autoAddFitShows } from '@/lib/admin/kopisAddShow';

export const maxDuration = 60;

/** 시간 한도 전에 멈출 여유 (공연 하나에 KOPIS 상세·포스터 복사로 몇 초 걸린다) */
const BUDGET_MS = 45_000;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  try {
    const result = await autoAddFitShows(Date.now() + BUDGET_MS);
    revalidatePath('/admin/reports');
    return Response.json(result);
  } catch (error) {
    console.error('KOPIS auto add cron', error);
    return Response.json({ error: error instanceof Error ? error.message : 'failed' }, { status: 500 });
  }
}
