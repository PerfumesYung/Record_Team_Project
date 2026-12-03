import '../../styles/design-tokens.css';
import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import GenreFilter from '../../components/ui/GenreFilter';

import HeartIcon from '../../components/ui/icons/HeartIcon';
import { getWishlist, addWishlist, removeWishlist } from '../../utils/api';

// .env에 설정한 FastAPI 주소를 사용
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const FORMATS = [
  { label: '전체 포맷', value: '' },
  { label: 'LP', value: 'LP' },
  { label: 'CD', value: 'CD' },
];

const SORT_OPTIONS = [
  { label: '최신 등록순', value: 'latest' },
  { label: '낮은 가격순', value: 'price_asc' },
  { label: '높은 가격순', value: 'price_desc' },
  { label: '제목순', value: 'title' },
];

function AlbumList({ currentUser, authLoading }) {
  // 주소의 format 값이 헤더와 목록의 포맷 선택 기준입니다.
  const [searchParams, setSearchParams] = useSearchParams();
  const formatParam = searchParams.get('format');
  const selectedFormat = formatParam === 'LP' || formatParam === 'CD' ? formatParam : '';

  const [albums, setAlbums] = useState([]);
  const [total, setTotal] = useState(0);

  // 찜한 음반 번호를 저장합니다.
  const [wishedIds, setWishedIds] = useState([]);

  // 찜 목록을 불러오는 중인지 확인합니다.
  const [wishLoading, setWishLoading] = useState(false);

  // 찜 목록을 불러오지 못하면 버튼을 잠시 비활성화합니다.
  const [wishUnavailable, setWishUnavailable] = useState(false);

  // 요청 중인 음반의 번호를 저장합니다.
  const [busyIds, setBusyIds] = useState([]);

  // 오류가 있으면 화면에 표시합니다.
  const [wishError, setWishError] = useState('');
  // 페이지 번호도 주소에서 관리해 포맷 변경 시 첫 페이지로 돌아갑니다.
  const requestedPage = Number(searchParams.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const setPage = (value) => {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      const nextPage = typeof value === 'function' ? value(page) : value;
      if (nextPage === 1) params.delete('page');
      else params.set('page', String(nextPage));
      return params;
    });
  };
  const size = 12;

  const selectedGenre = searchParams.get('genre') || '';
  const requestedSort = searchParams.get('sort');
  const sort = SORT_OPTIONS.some((option) => option.value === requestedSort) ? requestedSort : 'latest';
  const keyword = (searchParams.get('keyword') || '').slice(0, 100);
  const searchFormRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
  let active = true;

  // 로그아웃 상태면 이전 찜 상태를 비웁니다.
  if (!currentUser) {
    setWishedIds([]);
    setWishLoading(false);
    setWishUnavailable(false);
    setWishError('');

    return () => {
      active = false;
    };
  }

  setWishLoading(true);
  setWishUnavailable(false);
  setWishError('');

  getWishlist()
    .then((result) => {
      if (active) {
        const ids = (result.items ?? []).map((item) => item.id);
        setWishedIds(ids);
      }
    })
    .catch(() => {
      if (active) {
        setWishUnavailable(true);
        setWishError('찜 목록을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.');
      }
    })
    .finally(() => {
      if (active) {
        setWishLoading(false);
      }
    });

  return () => {
    active = false;
  };
  }, [currentUser]);
async function handleToggleWishlist(event, album) {
  // 하트를 눌렀을 때 부모 카드의 상세페이지 이동을 막습니다.
  event.stopPropagation();

  if (!currentUser) {
    navigate('/login', { state: { from: '/albums' } });
    return;
  }

  if (wishLoading || busyIds.includes(album.id)) {
    return;
  }

  setBusyIds((ids) => [...ids, album.id]);
  setWishError('');

  try {
    if (wishedIds.includes(album.id)) {
      // 이미 찜했다면 찜 해제
      await removeWishlist(album.id);
      setWishedIds((ids) => ids.filter((id) => id !== album.id));
    } else {
      // 찜하지 않았다면 찜 등록
      await addWishlist(album.id);
      setWishedIds((ids) => [...ids, album.id]);
    }
  } catch (error) {
    setWishError(error.message || '찜을 변경하지 못했어요.');
  } finally {
    setBusyIds((ids) => ids.filter((id) => id !== album.id));
  }
}
  useEffect(() => {
    const controller = new AbortController();
    const fetchAlbums = async () => {
      setLoading(true);
      setLoadError('');
      try {
        // [API 명세 v0.3 일치] keyword, format, genre, sort, page, size 쿼리 파라미터 조립
        const params = new URLSearchParams();
        if (keyword) params.append('keyword', keyword);
        if (selectedFormat) params.append('format', selectedFormat);
        if (selectedGenre) params.append('genre', selectedGenre);
        if (sort) params.append('sort', sort);
        params.append('page', String(page));
        params.append('size', String(size));

        const response = await fetch(`${API_BASE}/api/albums?${params.toString()}`, { signal: controller.signal });

        if (!response.ok) {
          throw new Error(`서버 응답 오류: ${response.status}`);
        }

        const data = await response.json();

        setAlbums(Array.isArray(data.items) ? data.items : []);
        setTotal(typeof data.total === 'number' ? data.total : 0);
      } catch (error) {
        if (error.name === 'AbortError') return;
        console.error('음반 목록 조회 실패:', error);
        setAlbums([]);
        setTotal(0);
        setLoadError('음반을 불러오지 못했어요. 서버 연결을 확인하고 다시 시도해 주세요.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchAlbums();
    return () => controller.abort();
  }, [keyword, selectedFormat, selectedGenre, sort, page]);

  // 필터나 검색어, 정렬 기준이 바뀔 때는 항상 1페이지부터 다시 조회
  const handleSelectGenre = (genre) => {
    const params = new URLSearchParams(searchParams);
    if (genre) params.set('genre', genre);
    else params.delete('genre');
    params.delete('page');
    setSearchParams(params);
  };

  const handleSelectFormat = (format) => {
    // 기존 주소 조건을 복사
    const params = new URLSearchParams(searchParams);

    if (format) {
      // LP 또는 CD 선택
      params.set('format', format);
    } else {
      // 전체 포맷 선택
      params.delete('format');
    }

    params.delete('page');
    setSearchParams(params);
  };

  const handleSelectSort = (e) => {
    const params = new URLSearchParams(searchParams);
    if (e.target.value === 'latest') params.delete('sort');
    else params.set('sort', e.target.value);
    params.delete('page');
    setSearchParams(params);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    const value = e.currentTarget.elements.keyword.value.trim().slice(0, 100);
    e.currentTarget.elements.keyword.value = value;
    if (value) params.set('keyword', value);
    else params.delete('keyword');
    params.delete('page');
    setSearchParams(params);
  };

  const handleReset = () => {
    searchFormRef.current?.reset();
    setSearchParams(new URLSearchParams());
  };

  const totalPages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="bg-(--color-background) text-(--color-text) min-h-screen p-6">
      <header className="mb-6 border-b border-(--color-border) pb-4 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">ALBUMS 음반 목록</h1>
          <p className="text-(--color-text-muted) text-sm mt-1">
            낙원레코드의 엄선된 LP와 CD 입문용 라인업을 만나보세요. (총 {total}장)
          </p>
        </div>

        {/* 검색 UI (keyword) */}
        <form ref={searchFormRef} onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-auto">
          <input
            key={keyword}
            name="keyword"
            type="text"
            aria-label="음반명 또는 아티스트 검색"
            maxLength={100}
            defaultValue={keyword}
            placeholder="제목 또는 아티스트 검색..."
            className="px-4 py-2 rounded-lg text-sm bg-(--color-surface) border border-(--color-border) text-(--color-text) focus:outline-none focus:border-(--color-accent) w-full md:w-64"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-sm font-bold text-(--color-text) cursor-pointer shrink-0"
            style={{ backgroundColor: 'var(--color-accent)' }}
          >
            검색
          </button>
          {(keyword || selectedGenre || selectedFormat || sort !== 'latest') && (
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 rounded-lg text-sm bg-(--color-surface) border border-(--color-border) text-(--color-text-muted) hover:text-(--color-text) cursor-pointer shrink-0"
            >
              초기화
            </button>
          )}
        </form>
      </header>

      {/* 포맷(LP/CD), 정렬 기준 및 장르 필터 영역 */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {FORMATS.map((item) => {
              const isSelected = selectedFormat === item.value;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSelectFormat(item.value)}
                  className="font-heading px-3.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? 'var(--color-text)' : 'var(--color-surface)',
                    borderColor: isSelected ? 'var(--color-text)' : 'var(--color-border)',
                    color: isSelected ? 'var(--color-background)' : 'var(--color-text-muted)',
                    fontWeight: isSelected ? '700' : '400',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* 정렬 UI (sort) */}
          <select
            value={sort}
            onChange={handleSelectSort}
            aria-label="음반 정렬 기준"
            className="font-heading px-3 py-1.5 rounded-md text-xs bg-(--color-surface) border border-(--color-border) text-(--color-text) focus:outline-none focus:border-(--color-accent) cursor-pointer"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <GenreFilter currentGenre={selectedGenre} onSelectGenre={handleSelectGenre} />
      </div>

      {wishError && (
        <p role="alert" className="mt-4 text-sm text-(--color-accent)">
          {wishError}
        </p>
      )}

      {/* 로딩 및 음반 카드 그리드 */}
      {loading ? (
        <div className="text-center py-10 text-(--color-text-muted)">음반 데이터를 조율하고 있습니다...</div>
      ) : loadError ? (
        <p role="alert" className="py-10 text-center text-(--color-text-muted)">{loadError}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
            {albums.length > 0 ? (
              albums.map((album) => (
                <div
                  key={album.id}
                  onClick={() => navigate(`/albums/${album.id}`, { state: { from: location.pathname + location.search } })}
                  className="bg-(--color-surface) border border-(--color-border) p-4 rounded-lg transition-colors hover:bg-(--color-surface-hover) cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-square w-full bg-(--color-background) rounded-md overflow-hidden mb-4 relative">
                      <img
                        src={album.image_url || '/images/albums/placeholder.svg'}
                        alt={`${album.title} - ${album.artist} 음반 표지`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = '/images/albums/placeholder.svg';
                        }}
                      />
                      <button
                        type="button"
                        onClick={(event) => handleToggleWishlist(event, album)}
                        disabled={authLoading || wishLoading || wishUnavailable || busyIds.includes(album.id)}
                        aria-label={`${album.title} ${wishedIds.includes(album.id) ? '찜 해제' : '찜하기'}`}
                        aria-pressed={wishedIds.includes(album.id)}
                        className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center border border-(--color-border) bg-(--color-background) disabled:opacity-50 cursor-pointer"
                        style={{ color: wishedIds.includes(album.id) ? 'var(--color-accent)' : 'var(--color-text)' }}
                      >
                        <HeartIcon size={22} filled={wishedIds.includes(album.id)} />
                      </button>
                      {album.stock === 0 && (
                        <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                          <span className="text-xs font-bold px-3 py-1 rounded bg-(--color-surface) border border-(--color-border) text-(--color-text-muted)">
                            품절
                          </span>
                        </div>
                      )}
                    </div>
                    <h3 className="font-heading text-lg font-semibold truncate text-(--color-text)">{album.title}</h3>
                    <p className="text-(--color-text-muted) text-sm truncate mt-1">{album.artist}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-(--color-border) flex justify-between items-center">
                    <div className="flex gap-1.5">
                      <span className="font-heading text-xs px-2 py-0.5 rounded bg-(--color-background) border border-(--color-border) text-(--color-text-muted)">
                        {album.format}
                      </span>
                      <span className="font-heading text-xs px-2 py-0.5 rounded bg-(--color-background) border border-(--color-border) text-(--color-text-muted)">
                        {album.genre}
                      </span>
                    </div>
                    <span className="font-heading text-sm font-bold text-(--color-text)">
                      {Number(album.price).toLocaleString()}원
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-20 border border-dashed border-(--color-border) rounded-lg text-(--color-text-muted)">
                조건에 일치하는 음반이 없습니다.
              </div>
            )}
          </div>

          {/* 페이지네이션 버튼 */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-10">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="px-3 py-1.5 rounded border border-(--color-border) bg-(--color-surface) text-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                이전
              </button>
              <span className="font-heading text-sm px-3 text-(--color-text-muted)">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                className="px-3 py-1.5 rounded border border-(--color-border) bg-(--color-surface) text-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                다음
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default AlbumList;
