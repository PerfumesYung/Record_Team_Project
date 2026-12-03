import '../../styles/design-tokens.css';
import './album-detail-actions.css';
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom';

import AddToCartButton from '../cart/AddToCartButton';
import Reviews from '../reviews/Reviews';
import HeartIcon from '../../components/ui/icons/HeartIcon';
import { getWishlist, addWishlist, removeWishlist } from '../../utils/api';

// .env에 설정한 FastAPI 주소를 사용
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function AlbumDetail({ currentUser }) {
  const { albumId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const listAddress = location.state?.from?.startsWith('/albums') ? location.state.from : '/albums';
  const [relatedAlbums, setRelatedAlbums] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [relatedError, setRelatedError] = useState(false);

  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 찜 상태 관리
  const [isWished, setIsWished] = useState(false);
  const [wishLoading, setWishLoading] = useState(false);

  useEffect(() => {
    const fetchAlbumDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_BASE}/api/albums/${albumId}`);
        if (!response.ok) {
          throw new Error('음반 정보를 찾을 수 없습니다.');
        }
        const data = await response.json();
        setAlbum(data);
      } catch (err) {
        console.error('음반 상세 조회 실패:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (albumId) {
      fetchAlbumDetail();
    }
  }, [albumId]);

  // 같은 세부 장르의 다른 음반을 불러옵니다.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchRelatedAlbums() {
      setRelatedLoading(true);
      setRelatedError(false);
      setRelatedAlbums([]);
      try {
        const response = await fetch(`${API_BASE}/api/albums/${albumId}/related`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('추천 음반 조회 실패');
        const data = await response.json();
        setRelatedAlbums(data);
      } catch (err) {
        if (err.name !== 'AbortError') setRelatedError(true);
      } finally {
        if (!controller.signal.aborted) setRelatedLoading(false);
      }
    }

    if (albumId) fetchRelatedAlbums();
    return () => controller.abort();
  }, [albumId]);

  // 로그인 상태일 때 현재 앨범이 찜 목록에 있는지 확인
  useEffect(() => {
    if (!currentUser || !albumId) {
      setIsWished(false);
      return;
    }

    getWishlist()
      .then((result) => {
        const items = result.items ?? result;
        const wished = items.some((item) => Number(item.id) === Number(albumId));
        setIsWished(wished);
      })
      .catch((err) => console.error('찜 상태 조회 실패:', err));
  }, [currentUser, albumId]);
  // 현재 보고 있는 음반을 바로 주문
  const handleDirectOrder = () => {
    // 로그인하지 않았다면 로그인 화면으로 이동
    if (!currentUser) {
      navigate('/login');
      return;
    }

    // 현재 음반 번호를 주문서 주소에 전달
    navigate(`/orders/new?albumId=${album.id}`);
  };
  // 하트 버튼 클릭 핸들러 (찜 등록 / 해제 토글)
  const handleToggleWishlist = async () => {
    if (!currentUser) {
      alert('로그인 후 이용할 수 있습니다.');
      navigate('/login');
      return;
    }

    if (wishLoading) return;
    setWishLoading(true);

    try {
      if (isWished) {
        await removeWishlist(album.id);
        setIsWished(false);
      } else {
        await addWishlist(album.id);
        setIsWished(true);
      }
    } catch (err) {
      alert(err.message || '처리 중 오류가 발생했습니다.');
    } finally {
      setWishLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-(--color-background) text-(--color-text-muted) min-h-screen p-6 text-center py-20">
        음반 상세 정보를 불러오는 중입니다...
      </div>
    );
  }

  if (error || !album) {
    return (
      <div className="bg-(--color-background) text-(--color-text) min-h-screen p-6 text-center py-20">
        <p className="text-(--color-text-muted) mb-4">{error || '존재하지 않는 음반입니다.'}</p>
        <button
          type="button"
          onClick={() => navigate(listAddress)}
          className="px-4 py-2 rounded-lg text-sm bg-(--color-surface) border border-(--color-border) cursor-pointer"
        >
          목록으로 돌아가기
        </button>
      </div>
    );
  }

  // 음반과 아티스트 이름으로 각 음악 서비스에서 검색합니다.
  const musicSearch = encodeURIComponent(`${album.artist} ${album.title}`);

  return (
    <div className="bg-(--color-background) text-(--color-text) min-h-screen p-6">
      <div className="max-w-5xl mx-auto">
        <button
          type="button"
          onClick={() => navigate(listAddress)}
          className="text-sm text-(--color-text-muted) hover:text-(--color-text) mb-6 cursor-pointer"
        >
          ← 음반 목록으로 돌아가기
        </button> 

        {/* 상단: 음반 커버 및 상세 정보 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-(--color-surface) border border-(--color-border) p-6 rounded-xl">
          <div className="aspect-square w-full bg-(--color-background) rounded-lg overflow-hidden">
            <img
              src={album.image_url || '/images/albums/placeholder.svg'}
              alt={`${album.title} - ${album.artist}`}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = '/images/albums/placeholder.svg';
              }}
            />
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="font-heading text-xs px-2.5 py-1 rounded bg-(--color-background) border border-(--color-border) text-(--color-text)">
                  {album.format}
                </span>
                <span className="font-heading text-xs px-2.5 py-1 rounded bg-(--color-background) border border-(--color-border) text-(--color-text-muted)">
                  {album.genre}
                </span>
              </div>

              <h1 className="font-heading text-3xl font-bold text-(--color-text)">{album.title}</h1>
              <p className="text-lg text-(--color-text-muted) mt-1">{album.artist}</p>

              <p className="font-heading text-2xl font-bold mt-6" style={{ color: 'var(--color-accent)' }}>
                {Number(album.price).toLocaleString()}원
              </p>

              {/* 재고 상태 안내 */}
              <div className="mt-6 pt-6 border-t border-(--color-border) text-sm">
                <span className="text-(--color-text-muted) mr-3">재고 상태</span>
                {album.stock > 0 ? (
                  <span className="text-(--color-text) font-medium">구매 가능 (잔여 {album.stock}개)</span>
                ) : (
                  <span className="font-bold" style={{ color: 'var(--color-accent)' }}>품절</span>
                )}
              </div>
            </div>
            <div>
              {/* 바로 주문 버튼 */}
              <div className="mt-8 pt-6 border-t border-(--color-border)">
                <button
                    type="button"
                    onClick={handleDirectOrder}
                    disabled={album.stock < 1}
                    className="w-full bg-(--color-accent) px-5 py-4 font-bold text-(--color-background) disabled:opacity-60"
                  >
                  {album.stock < 1 ? '품절' : '바로구매 →'}
                </button>
              </div>
              {/* 장바구니 버튼 + 찜(하트) 버튼 */}
              <div className="album-purchase-actions mt-3 flex items-start gap-3">
                <div className="flex-1">
                  <AddToCartButton albumId={album.id} stock={album.stock} />
                </div>
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  disabled={wishLoading}
                  aria-label={isWished ? '찜 해제' : '찜하기'}
                  className="album-wishlist-button flex items-center justify-center border border-(--color-border) bg-(--color-background) hover:border-(--color-text) transition cursor-pointer"
                  style={{ color: isWished ? 'var(--color-accent)' : 'var(--color-text)' }}
                >
                  <HeartIcon size={22} filled={isWished} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <section className="album-listen" aria-labelledby="album-listen-heading">
          <div>
            <p className="album-listen__eyebrow">LISTEN BEFORE YOU COLLECT</p>
            <h2 id="album-listen-heading">이 음반 들어보기</h2>
            <p className="album-listen__description">아티스트와 음반명으로 음악을 검색해요.</p>
          </div>
          <div className="album-listen__links">
            <a href={`https://music.youtube.com/search?q=${musicSearch}`} target="_blank" rel="noopener noreferrer">
              YouTube Music에서 검색 <span aria-hidden="true">↗</span><span className="sr-only"> (새 탭)</span>
            </a>
            <a href={`https://open.spotify.com/search/${musicSearch}`} target="_blank" rel="noopener noreferrer">
              Spotify에서 검색 <span aria-hidden="true">↗</span><span className="sr-only"> (새 탭)</span>
            </a>
          </div>
        </section>

        <section className="related-albums" aria-labelledby="related-albums-heading">
          <div className="related-albums__heading">
            <div>
              <p className="related-albums__eyebrow">MORE TO LISTEN</p>
              <h2 id="related-albums-heading">이런 음반은 어떠세요?</h2>
              <p className="related-albums__description">같은 장르의 음반을 함께 골랐어요.</p>
            </div>
            <Link to="/albums" className="related-albums__all">전체 음반 보기 →</Link>
          </div>
          {relatedLoading ? (
            <p className="related-albums__message">음반을 불러오는 중입니다.</p>
          ) : relatedError ? (
            <p className="related-albums__message" role="status">추천 음반을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</p>
          ) : relatedAlbums.length === 0 ? (
            <p className="related-albums__message">아직 같은 장르에서 추천할 음반이 없어요.</p>
          ) : (
            <div className="related-albums__grid">
              {relatedAlbums.map((item) => (
                <Link key={item.id} to={`/albums/${item.id}`} state={{ from: listAddress }} className="related-albums__card">
                  <div className="related-albums__cover">
                    <img
                      src={item.image_url || '/images/albums/placeholder.svg'}
                      alt={`${item.title} - ${item.artist} 음반 표지`}
                      onError={(event) => { event.currentTarget.src = '/images/albums/placeholder.svg'; }}
                    />
                  </div>
                  <p className="related-albums__meta">{item.format} / {item.genre}</p>
                  <h3>{item.title}</h3>
                  <p className="related-albums__artist">{item.artist}</p>
                  <p className="related-albums__price">{Number(item.price).toLocaleString()}원</p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 음반 리뷰 */}
        <div className="mt-8 bg-(--color-surface) border border-(--color-border) p-6 rounded-xl">
          <Reviews albumId={album.id} isAuthenticated={Boolean(currentUser)} />
        </div>
      </div>
    </div>
  );
}

export default AlbumDetail;
