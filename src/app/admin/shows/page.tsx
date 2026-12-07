import ShowsTable from '@/components/admin/ShowsTable';
import { PageHeader } from '@/components/admin/ui';
import { requireAdmin } from '@/lib/admin/guard';
import { listShows } from '@/lib/admin/queries';

// 관리자 확인(세션)이 먼저라 이동이 서버 응답을 기다린다.
export const instant = false;

export default async function AdminShowsPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Shows" action={{ href: '/admin/shows/new', label: '공연 추가' }} />
      <ShowsTable shows={await listShows()} />
    </>
  );
}
