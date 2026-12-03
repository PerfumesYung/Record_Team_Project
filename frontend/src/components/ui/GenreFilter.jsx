import { GENRES } from '../../constants/genres';

const mainGenres = GENRES.filter(genre => !genre.includes(' / '));
const selectClass = 'mt-2 block w-full cursor-pointer rounded-md border border-(--color-border) bg-(--color-surface) px-3 py-2 text-sm font-normal text-(--color-text) focus-visible:outline-(--color-accent)';

export default function GenreFilter({ currentGenre, onSelectGenre, label = '장르' }) {
  const [mainGenre] = currentGenre.split(' / ');
  const subGenres = GENRES.filter(genre => genre.startsWith(mainGenre + ' / '));

  return (
    <div className="my-4 flex flex-wrap items-end gap-x-4 gap-y-3">
      <label className="min-w-36 flex-1 text-xs font-semibold sm:max-w-60">
        {label}
        <select className={selectClass} value={mainGenre} onChange={event => onSelectGenre(event.target.value)}>
          <option value="">전체 장르</option>
          {mainGenres.map(genre => <option key={genre}>{genre}</option>)}
          {mainGenre && !mainGenres.includes(mainGenre) && <option>{mainGenre}</option>}
        </select>
      </label>
      {subGenres.length > 0 && (
        <label className="min-w-36 flex-1 text-xs font-semibold sm:max-w-60">
          세부 장르
          <select className={selectClass} value={currentGenre} onChange={event => onSelectGenre(event.target.value)}>
            <option value={mainGenre}>모든 스타일</option>
            {subGenres.map(genre => <option key={genre} value={genre}>{genre.split(' / ')[1]}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
