import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SearchIcon from '../ui/icons/SearchIcon';
import ProfileIcon from '../ui/icons/ProfileIcon';
import CartIcon from '../ui/icons/CartIcon';
import './Header.css';

export default function Header({ currentUser, onLogout }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const searchAreaRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchButtonRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchOpen) return undefined;
    const focusFrame = requestAnimationFrame(() => searchInputRef.current?.focus());

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        searchButtonRef.current?.focus();
      }
    }

    function handleOutsideClick(event) {
      if (!searchAreaRef.current?.contains(event.target) && !searchButtonRef.current?.contains(event.target)) {
        setSearchOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handleOutsideClick);
    };
  }, [searchOpen]);

  function handleSearch(event) {
    event.preventDefault();
    const keyword = searchText.trim();
    const params = new URLSearchParams();
    if (keyword) params.set('keyword', keyword);
    navigate(`/albums${params.size ? `?${params}` : ''}`);
    setSearchOpen(false);
  }

  return (
    <header className="site-header">
      <p className="site-header__notice">NAKWON RECORDS — OBJECTS FOR YOUR EVERYDAY LISTENING</p>
      <div className="site-header__inner">
        <nav className="site-header__menu" aria-label="음반 메뉴">
          <Link to="/albums" className='hover:text-[var(--color-accent)]'>ALL RECORDS</Link>
          <Link to="/albums?format=LP" className='hover:text-[var(--color-accent)]'>LP</Link>
          <Link to="/albums?format=CD" className='hover:text-[var(--color-accent)]'>CD</Link>
          <Link to="/recommendations" className='hover:text-[var(--color-accent)]'>취향 추천</Link>
        </nav>

        <Link className="site-header__brand" to="/" aria-label="낙원레코드 홈">
          <span>낙원레코드</span>
          <small>NAKWON RECORDS</small>
        </Link>

        <nav className="site-header__actions" aria-label="사용자 메뉴">
          <button ref={searchButtonRef} type="button" className="site-header__account cursor-pointer" aria-expanded={searchOpen} aria-controls="header-search" onClick={() => setSearchOpen((open) => !open)}>
            <SearchIcon /><span>검색</span>
          </button>
          
          {currentUser ? (
              <>
                <Link className="site-header__account" to="/mypage">
                  <ProfileIcon size={26} />
                  <span className='hover:text-[var(--color-accent)]'>내 계정</span>
                </Link>
                <button type="button" onClick={onLogout} className="cursor-pointer hover:text-[var(--color-accent)]">
                  로그아웃
                </button>
                {currentUser.is_admin === true && ( <Link to="/admin" className="whitespace-nowrap text-[14px] text-[var(--color-text)] no-underline hover:text-[var(--color-accent)]"> 관리자 페이지 </Link> )}
              </>
            ) : (
              <Link className="site-header__account" to="/login">
                <ProfileIcon size={26} />
                <span className='hover:text-[var(--color-accent)]'>로그인</span>
              </Link>
            )}
          <Link to="/cart" className="site-header__account"><CartIcon /><span className='hover:text-[var(--color-accent)]'>장바구니</span></Link>
        </nav>
      </div>
      <div ref={searchAreaRef} className={`site-header__search ${searchOpen ? 'is-open' : ''}`}>
        <div className="site-header__search-inner">
          <form id="header-search" role="search" aria-label="음반 검색" aria-hidden={!searchOpen} onSubmit={handleSearch}>
            <label htmlFor="header-search-input" className="sr-only">음반 검색</label>
            <div className="site-header__search-field">
              <input ref={searchInputRef} id="header-search-input" type="search" maxLength={100} placeholder="음반명이나 아티스트를 입력해 주세요" value={searchText} onChange={(event) => setSearchText(event.target.value)} tabIndex={searchOpen ? 0 : -1} />
              <button type="submit" tabIndex={searchOpen ? 0 : -1}>검색 <span aria-hidden="true">→</span></button>
            </div>
          </form>
        </div>
      </div>
    </header>
  );
}
