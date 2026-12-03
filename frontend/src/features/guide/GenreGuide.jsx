import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../lib/apiClient';
import RecommendationCard from '../recommendations/RecommendationCard';
import { genrePicks } from './genrePicks';

export default function GenreGuide({ genre }) {
  const [response, setResponse] = useState(null);
  const result = response?.genre === genre ? response : null;

  useEffect(() => {
    const controller = new AbortController();
    async function loadPicks() {
      const picks = genrePicks[genre];
      const matches = new Map();
      for (let page = 1; ; page++) {
        const query = new URLSearchParams({ genre, page, size: 50 });
        const { items, total } = await apiRequest('/api/albums?' + query, { signal: controller.signal });
        for (const [title, artist, mood, note] of picks) {
          const album = items.find(item => item.title === title && item.artist === artist && item.stock > 0);
          if (album && !matches.has(title)) matches.set(title, { ...album, album_id: album.id, mood, reason: note });
        }
        if (page * 50 >= total || !items.length || matches.size === picks.length) break;
      }
      if (!controller.signal.aborted) setResponse({ genre, albums: picks.map(([title]) => matches.get(title)).filter(Boolean) });
    }
    loadPicks().catch(() => {
      if (!controller.signal.aborted) setResponse({ genre, error: true });
    });
    return () => controller.abort();
  }, [genre]);

  return (
    <section className="mt-8" aria-label="장르별 추천">
      <h2 className="font-heading text-3xl font-bold">어떤 소리부터 들어볼까요?</h2>
      <nav aria-label="추천 장르" className="mt-6 flex flex-wrap gap-2">
        {Object.keys(genrePicks).map(name => (
          <Link key={name} to={'/guide?' + new URLSearchParams({ tab: 'genres', genre: name })}
            aria-current={genre === name ? 'true' : undefined}
            className="border border-[var(--color-border)] px-4 py-2 text-sm aria-[current=true]:border-[var(--color-accent)] aria-[current=true]:text-[var(--color-accent)] hover:underline">
            {name}
          </Link>
        ))}
      </nav>
      {!result?.albums?.length && <p role="status" className="my-8 text-[var(--color-text-muted)]">
        {!result ? '추천 음반을 고르는 중이에요.' : result.error ? '음반을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' : '지금 구매할 수 있는 입문 추천 음반이 없어요.'}
      </p>}
      {result?.albums?.length > 0 && (
        <ul className="my-8 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {result.albums.map(album => <RecommendationCard key={album.id} album={album} intro={album.mood} />)}
        </ul>
      )}
      <Link className="inline-block py-3 underline underline-offset-4" to={'/albums?' + new URLSearchParams({ genre })}>
        {genre} 음반 전체 보기 →
      </Link>
    </section>
  );
}
