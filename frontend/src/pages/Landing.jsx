import { Link, Navigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Landing = () => {
  const { user } = useAuth();
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => setReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener?.('change', updateMotionPreference);
    return () => mediaQuery.removeEventListener?.('change', updateMotionPreference);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    if (reducedMotion) {
      video.pause();
      return;
    }

    let cancelled = false;
    const startPlayback = () => {
      if (cancelled) return;
      const playback = video.play();
      playback?.catch((error) => {
        if (!cancelled && error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
          setVideoFailed(true);
        }
      });
    };

    if (video.readyState >= 2) startPlayback();
    else video.addEventListener('canplay', startPlayback, { once: true });

    return () => {
      cancelled = true;
      video.removeEventListener('canplay', startPlayback);
    };
  }, [reducedMotion, videoFailed]);

  if (user) {
    return <Navigate to="/daily" replace />;
  }

  return (
    <div className="landing-page bg-[#000000] text-[#F5F5F5] overflow-x-clip">
      <section className="relative isolate overflow-hidden bg-[#000000]">
        {!videoFailed && (
          <video
            aria-hidden="true"
            ref={videoRef}
            autoPlay={!reducedMotion}
            muted
            loop={!reducedMotion}
            playsInline
            preload="auto"
            poster="/videos/space-bg-poster.webp"
            onError={() => setVideoFailed(true)}
            className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
          >
            <source src="/videos/space-bg.mp4" type="video/mp4" />
          </video>
        )}
        <div aria-hidden="true" className="landing-hero-atmosphere absolute inset-0 z-[1]" />
        <div className="relative z-10 max-w-6xl mx-auto px-6 py-20 sm:py-32 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-[#f2a93b] mb-4 text-center">
            A NEW WHAT IF EVERY DAY
          </p>

          <h1 className="font-grotesk text-6xl lg:text-8xl tracking-tight font-bold text-[#F5F5F5] text-center mb-6 animate-fade-up" style={{ animationDelay: '0.1s', fontFamily: '"Space Grotesk", sans-serif' }}>
            What <span className="bg-gradient-to-r from-[#f6be66] to-[#f2a93b] bg-clip-text text-transparent             drop-shadow-[0_0_6px_rgba(242,169,59,0.4)] pr-4 -mr-4">if…?</span>
          </h1>

          <p className="mx-auto max-w-[36rem] font-body text-base sm:text-xl text-[#F5F5F5]/80 mb-10 leading-relaxed font-normal text-center">
            A new question every day. Vote, see what others think, and post your own what-ifs.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 w-56 h-11 sm:w-auto sm:h-auto bg-[#f2a93b] hover:bg-[#d9922b] text-[#000000] font-body text-xs uppercase tracking-widest font-semibold px-8 py-4 transition duration-200 cursor-pointer"
            >
              Get started
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center w-56 h-11 sm:w-auto sm:h-auto bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/[0.08] text-[#F5F5F5] hover:text-[#f2a93b] font-body text-xs uppercase tracking-widest font-semibold px-8 py-4 transition duration-200 cursor-pointer"
            >
              I have an account
            </Link>
          </div>
        </div>
      </section>

      <section
        style={{ backgroundImage: 'radial-gradient(ellipse at top left, rgba(242,169,59,0.07), transparent 60%)' }}
        className="w-full bg-[#000000] text-left"
      >
        <div className="max-w-6xl mx-auto px-6 pt-20 sm:pt-28 pb-16 sm:pb-24">
          <p className="font-mono text-xs tracking-widest text-[#f2a93b] uppercase mb-2">
            FEATURED WHAT-IFS
          </p>
          <h2 className="font-heading text-3xl sm:text-3xl font-semibold text-[#F5F5F5] mb-3">
            Explore Fascinating Scenarios
          </h2>
          <p className="mb-10 max-w-4xl font-body text-sm sm:text-base leading-relaxed text-[#A1A1AA]">
            Dive into mind-bending what-if possibilities, share your thoughts, and discover what others think.
          </p>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[
              {
                badge: 'SPACE & PHYSICS',
                question: 'What if you fell into a black hole?',
                description: 'As you got closer, gravity would become incredibly strong, stretching your body like a noodle in a process called spaghettification. Once you crossed the event horizon, escaping would be impossible. No one knows what lies beyond.',
              },
              {
                badge: 'EARTH & NATURE',
                question: 'What if Earth suddenly stopped spinning?',
                description: 'Everything not firmly anchored would keep hurtling east at incredible speeds. Massive supersonic winds and tsunamis would sweep across continents, causing global destruction and making survival nearly impossible.',
              },
              {
                badge: 'MULTIVERSE',
                question: 'What if Captain America had never returned the Infinity Stones?',
                description: "The alternate timelines created during the Avengers' time heist would be left vulnerable and permanently splintered. Without the stones in their proper times, some realities would lose their defenses against devastating cosmic threats.",
              },
            ].map(({ badge, question, description }) => (
              <article key={question} className="featured-card-gradient flex h-full flex-col rounded-xl border border-white/[0.08] bg-[#0A0A0A] p-6 transition duration-200 hover:border-[#f2a93b]/40 hover:shadow-[0_16px_48px_rgba(242,169,59,0.07)] sm:p-7">
                <span className="mb-5 inline-flex w-fit items-center rounded-full border border-[#f2a93b]/20 bg-[#f2a93b]/[0.07] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wide text-[#f2a93b]">
                  {badge}
                </span>
                <h3 className="mb-6 font-heading text-lg font-bold leading-snug text-[#F5F5F5] sm:text-[19px]">
                  {question}
                </h3>
                <div className="mb-7 flex-1">
                  <span className="mb-2 block font-mono text-[10px] uppercase tracking-[0.18em] text-[#f2a93b]">
                    WHAT MIGHT HAPPEN
                  </span>
                  <p className="font-body text-sm leading-relaxed text-[#F5F5F5]/75">
                    {description}
                  </p>
                </div>
                <Link to="/daily" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#f2a93b]/50 px-5 font-body text-xs font-semibold uppercase tracking-widest text-[#f2a93b] transition-colors duration-200 hover:bg-[#f2a93b] hover:text-[#000000]">
                  Explore Scenario <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        style={{ backgroundImage: 'radial-gradient(ellipse at top right, rgba(242,169,59,0.06), transparent 60%)' }}
        className="w-full bg-[#000000] text-left"
      >
        <div className="max-w-6xl mx-auto px-6 pb-12 sm:pb-14">
          <h2 className="font-heading text-3xl sm:text-3xl font-bold text-[#F5F5F5] mb-10">
            What you get
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            <div>
              <h4 className="font-heading text-lg font-normal text-[#f2a93b] mb-2">Daily</h4>
              <p className="font-body text-sm text-[#A1A1AA] leading-relaxed">
                A new what-if every day. Pick what you think would happen and see how others voted.
              </p>
            </div>
            <div>
              <h4 className="font-heading text-lg font-normal text-[#f2a93b] mb-2">Community</h4>
              <p className="font-body text-sm text-[#A1A1AA] leading-relaxed">
                Post your own what-ifs. Like, comment and share what others are asking.
              </p>
            </div>
            <div>
              <h4 className="font-heading text-lg font-normal text-[#f2a93b] mb-2">Streak</h4>
              <p className="font-body text-sm text-[#A1A1AA] leading-relaxed">
                Build a daily streak. Come back every day and keep it going.
              </p>
            </div>
            <div>
              <h4 className="font-heading text-lg font-normal text-[#f2a93b] mb-2">Categories</h4>
              <p className="font-body text-sm text-[#A1A1AA] leading-relaxed">
                Browse by category. What-ifs from movies, anime, myths, science and more.
              </p>
            </div>
            <div>
              <h4 className="font-heading text-lg font-normal text-[#f2a93b] mb-2">Ask AI</h4>
              <p className="font-body text-sm text-[#A1A1AA] leading-relaxed">
                Ask your own what-if. Type any scenario and get an AI answer in seconds.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-20 w-full border-t border-white/[0.08] bg-[#000000] text-left">
        <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:py-12">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-[2fr_1fr_1fr] md:gap-x-12 md:gap-y-8">
            <div className="col-span-2 flex min-w-0 flex-col items-center text-center gap-2 md:col-span-1 md:items-start md:text-left">
              <Link to="/" className="inline-flex min-h-10 items-center font-heading text-base font-bold tracking-tight sm:text-lg">
                <span><span className="text-[#FFFFFF]">WHAT</span><span className="text-[#f2a93b]"> IF?</span></span>
              </Link>
              <p className="font-body text-sm leading-relaxed text-[#A1A1AA]">Ask a what-if. See where it leads.</p>
            </div>
            <div className="flex min-w-0 flex-col items-start">
              <h2 className="mb-2 font-mono text-xs uppercase tracking-widest text-[#A1A1AA]">EXPLORE</h2>
              <div className="flex flex-col items-start">
                <Link to="/contact" className="inline-flex min-h-10 items-center font-body text-sm text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">Contact</Link>
                <Link to="/login" className="inline-flex min-h-10 items-center font-body text-sm text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">Login</Link>
                <Link to="/register" className="inline-flex min-h-10 items-center font-body text-sm text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">Register</Link>
              </div>
            </div>
            <div className="flex min-w-0 flex-col items-start justify-self-end md:justify-self-auto">
              <h2 className="mb-2 font-mono text-xs uppercase tracking-widest text-[#A1A1AA]">SOCIAL</h2>
              <div className="flex flex-col items-start">
                <a href="https://github.com/Priyanshu12334" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-3 font-body text-sm text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.6.1.8-.3.8-.6v-2.1c-3.1.7-3.8-1.3-3.8-1.3-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1 1 .1.8 2.5 4.1 1.8.1-.8.4-1.3.7-1.6-2.5-.3-5.1-1.3-5.1-5.5 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.5.1-3.1 0 0 .9-.3 3.1 1.1a10.7 10.7 0 0 1 5.7 0c2.2-1.4 3.1-1.1 3.1-1.1.6 1.6.2 2.8.1 3.1.7.8 1.1 1.8 1.1 3 0 4.2-2.6 5.1-5.1 5.4.4.3.8 1 .8 2v3c0 .3.2.7.8.6A11.1 11.1 0 0 0 12 .9Z" /></svg>
                  GitHub
                </a>
                <a href="https://www.linkedin.com/in/priyanshu-suyal-5732b224a" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-3 font-body text-sm text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M20.4 2H3.6C2.7 2 2 2.7 2 3.6v16.8c0 .9.7 1.6 1.6 1.6h16.8c.9 0 1.6-.7 1.6-1.6V3.6c0-.9-.7-1.6-1.6-1.6ZM8 19H5V9h3v10ZM6.5 7.6a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6ZM19 19h-3v-4.9c0-1.2 0-2.7-1.7-2.7s-2 1.3-2 2.6V19H9V9h3v1.4h.1a3.3 3.3 0 0 1 3-1.7c3.2 0 3.9 2.1 3.9 4.8V19Z" /></svg>
                  LinkedIn
                </a>
                <a href="https://portfolio-ten-blond-87.vercel.app" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-3 font-body text-sm text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></svg>
                  Portfolio
                </a>
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-4 border-t border-white/10 pt-4 text-[13px] sm:flex-nowrap sm:gap-2 sm:text-xs">
            <p className="order-1 font-body text-[#A1A1AA] whitespace-nowrap">Built by Priyanshu Suyal</p>
            <p className="order-3 basis-full flex items-center justify-center font-body text-[#A1A1AA] whitespace-nowrap sm:order-2 sm:basis-auto">
              <Link to="/privacy" className="inline-flex min-h-[36px] sm:min-h-0 -my-2 sm:my-0 items-center text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">Privacy</Link>
              <span aria-hidden="true" className="mx-3">&middot;</span>
              <Link to="/terms" className="inline-flex min-h-[36px] sm:min-h-0 -my-2 sm:my-0 items-center text-[#A1A1AA] transition-colors duration-200 hover:text-[#FFB52E] no-underline">Terms</Link>
            </p>
            <p className="order-2 font-body text-[#A1A1AA] whitespace-nowrap sm:order-3">&copy; {new Date().getFullYear()} WHAT IF?</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
