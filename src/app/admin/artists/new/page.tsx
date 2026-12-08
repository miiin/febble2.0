import ArtistForm from '@/components/admin/ArtistForm';
import { PageHeader } from '@/components/admin/ui';
import { requireAdmin } from '@/lib/admin/guard';
import { listArtistOptions, listGenres } from '@/lib/admin/queries';

// 관리자 확인(세션)이 먼저라 이동이 서버 응답을 기다린다.
export const instant = false;

export default async function NewArtistPage() {
  await requireAdmin();
  const [genres, artists] = await Promise.all([listGenres(), listArtistOptions()]);
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="New artist" />
      <ArtistForm knownGenres={genres} takenIds={artists.map((artist) => artist.id)} />
    </div>
  );
}
