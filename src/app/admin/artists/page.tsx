import ArtistsTable from '@/components/admin/ArtistsTable';
import { PageHeader } from '@/components/admin/ui';
import { requireAdmin } from '@/lib/admin/guard';
import { listArtists } from '@/lib/admin/queries';

// 관리자 확인(세션)이 먼저라 이동이 서버 응답을 기다린다.
export const instant = false;

export default async function AdminArtistsPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Artists" action={{ href: '/admin/artists/new', label: '아티스트 추가' }} />
      <ArtistsTable artists={await listArtists()} />
    </>
  );
}
