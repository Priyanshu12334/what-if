import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, doLogout, loggingOut, setLoggingOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8);
  const isMountedRef = useRef(true);
  const logoutTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimeout(logoutTimerRef.current);
      clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showLogoutModal && !loggingOut) setShowLogoutModal(false);
        if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLogoutModal, mobileMenuOpen, loggingOut]);

  const errorToast = logoutError ? (
    <div
      role="alert"
      className="fixed bottom-5 right-5 z-50 border border-red-500/30 bg-[#0D0D0D] px-4 py-3 font-body text-sm text-red-400 shadow-xl"
    >
      {logoutError}
    </div>
  ) : null;

  if (pathname === '/login' || pathname === '/register') {
    return errorToast;
  }

  const confirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setShowLogoutModal(false);
    setLogoutError('');

    try {
      await Promise.all([
        doLogout(),
        new Promise((resolve) => {
          logoutTimerRef.current = setTimeout(resolve, 800);
        })
      ]);

      if (!isMountedRef.current) return;
      logout();
      setLoggingOut(false);
      navigate('/login', { replace: true });
    } catch (err) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;

      if (!isMountedRef.current) return;
      setLoggingOut(false);
      setLogoutError(err?.message || 'Failed to log out. Please try again.');
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        if (isMountedRef.current) setLogoutError('');
      }, 4000);
    }
  };

  const navLinkClass = (path) =>
    `font-mono ${pathname === path ? 'font-semibold' : 'font-medium'} text-xs uppercase tracking-widest border-b pb-1 transition ${
      pathname === path
        ? 'border-[#f2a93b] text-[#f2a93b]'
        : 'border-transparent text-[#A1A1AA] hover:text-[#F5F5F5]'
    }`;

  const mobileNavLinkClass = (path) =>
    `font-mono ${pathname === path ? 'font-semibold' : 'font-medium'} text-[15px] uppercase tracking-widest py-4 text-center transition block ${
      pathname === path
        ? 'text-[#f2a93b]'
        : 'text-[#D4D4D8] hover:text-[#F5F5F5]'
    }`;

  return (
    <>
      <nav
        className={`sticky top-0 z-50 h-16 border-b bg-[#000000]/85 backdrop-blur-md ${scrolled ? 'border-white/[0.06]' : 'border-transparent'}`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            to={user ? '/daily' : '/'}
            className="inline-flex items-center gap-2 font-heading text-lg sm:text-xl font-bold tracking-tight text-[#F5F5F5] hover:opacity-90 transition"
          >
            <span><span className="text-[#FFFFFF]">WHAT</span><span className="text-[#f2a93b]"> IF?</span></span>
          </Link>

          {user ? (
            <>
              {/* Desktop Menu */}
              <div className="hidden sm:flex items-center gap-8">
                <Link to="/daily" className={navLinkClass('/daily')}>
                  Daily
                </Link>
                <Link to="/community" className={navLinkClass('/community')}>
                  Community
                </Link>
                <Link to="/categories" className={navLinkClass('/categories')}>
                  Categories
                </Link>
                <Link to="/ask" className={`${navLinkClass('/ask')} [word-spacing:-0.3em] whitespace-nowrap`}>
                  Ask AI
                </Link>
                <Link to="/history" className={navLinkClass('/history')}>
                  Recent
                </Link>
                <Link to="/contact" className={navLinkClass('/contact')}>
                  Contact
                </Link>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setShowLogoutModal(true)}
                  className="inline-flex items-center justify-center h-8 px-3 text-xs font-mono uppercase tracking-widest rounded-lg bg-[#D93F45] text-white font-medium transition-colors duration-200 hover:bg-[#C2343A] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Logout
                </button>
              </div>

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="sm:hidden relative flex h-8 w-8 items-center justify-center bg-transparent text-[#FFFFFF] hover:text-[#FFFFFF] transition cursor-pointer"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                <span aria-hidden="true" className={`absolute left-1/2 top-1/2 h-px w-[18px] -translate-x-1/2 bg-current transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${mobileMenuOpen ? 'translate-y-0 rotate-45' : '-translate-y-1'}`} />
                <span aria-hidden="true" className={`absolute left-1/2 top-1/2 h-px w-[18px] -translate-x-1/2 bg-current transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${mobileMenuOpen ? 'translate-y-0 -rotate-45' : 'translate-y-1'}`} />
              </button>
            </>
          ) : (
            <>
              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden relative flex h-8 w-8 items-center justify-center bg-transparent text-[#FFFFFF] hover:text-[#FFFFFF] transition cursor-pointer"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                <span aria-hidden="true" className={`absolute left-1/2 top-1/2 h-px w-[18px] -translate-x-1/2 bg-current transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${mobileMenuOpen ? 'translate-y-0 rotate-45' : '-translate-y-1'}`} />
                <span aria-hidden="true" className={`absolute left-1/2 top-1/2 h-px w-[18px] -translate-x-1/2 bg-current transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${mobileMenuOpen ? 'translate-y-0 -rotate-45' : 'translate-y-1'}`} />
              </button>

              {/* Desktop Menu */}
              <div className="hidden md:flex items-center gap-8">
                <Link
                  to="/community"
                  className="font-mono text-xs uppercase tracking-widest border-b pb-1 border-transparent text-white hover:text-[#f2a93b] transition"
                >
                  Community
                </Link>
                <Link
                  to="/login"
                  className="font-mono text-xs uppercase tracking-widest border-b pb-1 border-transparent text-white hover:text-[#f2a93b] transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-[#f2a93b] hover:bg-[#d9922b] text-[#000000] px-4 py-2 font-body text-xs uppercase tracking-widest font-semibold transition"
                >
                  Register
                </Link>
              </div>
            </>
          )}
        </div>

      </nav>

      {mobileMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={mobileMenuOpen ? 0 : -1}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-30 bg-transparent sm:hidden pointer-events-auto"
          />
          <div
            aria-hidden={!mobileMenuOpen}
            inert={!mobileMenuOpen ? '' : undefined}
            data-open={mobileMenuOpen}
            className={`mobile-menu fixed inset-0 z-40 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#000000] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[calc(4rem+env(safe-area-inset-top))] sm:hidden motion-reduce:transform-none ${mobileMenuOpen ? 'translate-x-0 opacity-100 visible pointer-events-auto' : 'translate-x-full opacity-0 invisible pointer-events-none'}`}
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="flex min-h-full flex-col items-center justify-center gap-2">
                {user ? (
                  [
                    ['/daily', 'Daily'],
                    ['/community', 'Community'],
                    ['/categories', 'Categories'],
                    ['/ask', 'Ask AI'],
                    ['/history', 'Recent'],
                    ['/contact', 'Contact']
                  ].map(([path, label]) => (
                    <Link
                      key={path}
                      to={path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`${mobileNavLinkClass(path)} w-full max-w-sm ${path === '/ask' ? '[word-spacing:-0.3em] whitespace-nowrap' : ''}`}
                    >
                      {label}
                    </Link>
                  ))
                ) : (
                  [
                    ['/community', 'Community'],
                    ['/login', 'Login'],
                    ['/register', 'Register']
                  ].map(([path, label]) => (
                    <Link
                      key={path}
                      to={path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={path === '/register'
                        ? 'inline-flex items-center justify-center w-40 h-11 !rounded-lg bg-[#f2a93b] hover:bg-[#d9922b] text-[#000000] font-body text-xs uppercase tracking-widest font-semibold transition'
                        : mobileNavLinkClass(path)}
                    >
                      {label}
                    </Link>
                  ))
                )}
              </div>
            </div>
            {user && (
              <div className="mt-auto border-t border-white/[0.08] pt-4">
                <div className="flex justify-center w-full">
                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="inline-flex items-center justify-center h-9 w-32 text-xs font-mono uppercase tracking-widest rounded-lg bg-[#D93F45] text-white font-medium transition-colors duration-200 hover:bg-[#C2343A] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLogoutModal(false);
          }}
        >
          <div className="modal-card border border-white/[0.08] bg-[#0D0D0D] p-6 sm:p-8 max-w-md w-full text-left relative">
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#F5F5F5] mb-3">
              Are you sure you want to logout?
            </h2>
            <p className="font-body text-sm text-[#A1A1AA] mb-8 leading-relaxed">
              You will need to sign in again to record answers or ask what-if questions.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setShowLogoutModal(false)}
                className="inline-flex items-center justify-center h-9 py-0 w-full rounded-lg border border-white/[0.08] hover:border-white/[0.08] text-[#F5F5F5]/80 hover:text-[#F5F5F5] px-5 font-body text-[11px] uppercase tracking-widest font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={confirmLogout}
                className="inline-flex items-center justify-center h-9 py-0 w-full rounded-lg bg-[#e5484d] hover:bg-[#e64046] text-white px-5 font-body text-[11px] uppercase tracking-widest font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
      {errorToast}
    </>
  );
};

export default Navbar;

