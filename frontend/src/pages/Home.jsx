import { useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { fetchCachedData, getCachedData, setCachedData } from '../api/memoryCache';
import { useAuth } from '../context/AuthContext';
import Skeleton from '../components/Skeleton';

const getIstDate = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
};

const getYesterdayCacheKey = (userId, date) => `daily:yesterday:${userId}:${date}`;

const isYesterdayDismissed = (userId, date) => {
  if (!userId || !date) return false;
  try {
    return localStorage.getItem(`daily:yesterday-dismissed:${userId}:${date}`) === '1';
  } catch {
    return false;
  }
};

const isValidYesterdayResult = (data) =>
  data &&
  typeof data === 'object' &&
  typeof data.label === 'string' &&
  typeof data.date === 'string' &&
  typeof data.question === 'string' &&
  Number.isInteger(data.vote) &&
  Array.isArray(data.options) &&
  Boolean(data.options[data.vote]);

const readYesterdayCache = (userId, date) => {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(getYesterdayCacheKey(userId, date));
    const data = raw ? JSON.parse(raw) : null;
    return isValidYesterdayResult(data) ? data : null;
  } catch {
    return null;
  }
};

const writeYesterdayCache = (userId, date, data) => {
  if (!userId) return;
  try {
    localStorage.setItem(getYesterdayCacheKey(userId, date), JSON.stringify(data));
  } catch {}
};

const Home = () => {
  const { user } = useAuth();
  const cacheKey = `daily:${new Date().toISOString().slice(0, 10)}:${user?.id || 'current'}`;
  const [poll, setPoll] = useState(() => getCachedData(cacheKey) || null);
  const [selectedOption, setSelectedOption] = useState(() => getCachedData(cacheKey)?.myVote ?? null);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(() => getCachedData(cacheKey) === undefined);
  const [voting, setVoting] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [animFade, setAnimFade] = useState(true);
  const [animProgress, setAnimProgress] = useState(null);
  const [justVoted, setJustVoted] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [initialYesterday] = useState(() => {
    if (!user?.id) return null;
    const date = getIstDate();
    const data = readYesterdayCache(user.id, date);
    if (!data) return null;
    return { data, dismissed: isYesterdayDismissed(user.id, data.date) };
  });
  const [yesterdayResult, setYesterdayResult] = useState(initialYesterday?.data || null);
  const [yesterdayDismissed, setYesterdayDismissed] = useState(Boolean(initialYesterday?.dismissed));
  const [yesterdayVisible, setYesterdayVisible] = useState(Boolean(initialYesterday?.data) && !initialYesterday?.dismissed);
  const restoredFromCacheRef = useRef(Boolean(initialYesterday?.data));
  const [feedbackPct, setFeedbackPct] = useState(null);
  const feedbackRafRef = useRef(null);
  const [error, setError] = useState('');

  const hasVoted = poll?.myVote !== null && poll?.myVote !== undefined;
  const activeOption = hasVoted ? poll.myVote : selectedOption;

  const getVoteFeedback = () => {
    const options = poll?.results?.options;
    if (!hasVoted || !options?.length) return null;
    const myPct = options[poll.myVote]?.percentage;
    if (myPct === undefined) return null;
    const percentages = options.map((o) => o.percentage);
    const maxPct = Math.max(...percentages);
    const minPct = Math.min(...percentages);
    const displayPct = feedbackPct ?? myPct;
    const pct = <span className="font-bold text-[#f2a93b]">{displayPct}%</span>;
    if (myPct === maxPct) return <>You&apos;re with the majority. {pct} picked this.</>;
    if (myPct === minPct) return <>Rare pick! Only {pct} chose this.</>;
    return <>{pct} picked the same as you.</>;
  };

  const voteFeedback = getVoteFeedback();

  useEffect(() => {
    loadPoll();
    return () => {
      if (feedbackRafRef.current) cancelAnimationFrame(feedbackRafRef.current);
    };
  }, []);

  useEffect(() => {
    const loadYesterday = async () => {
      if (!user) return;
      try {
        const { data } = await api.get('/daily/yesterday');
        if (!data.label || !data.date || !data.question || data.vote === null || data.vote === undefined) {
          setYesterdayDismissed(true);
          return;
        }
        if (isYesterdayDismissed(user.id, data.date)) {
          writeYesterdayCache(user.id, getIstDate(), data);
          setYesterdayDismissed(true);
          return;
        }
        setYesterdayDismissed(false);
        const changed = !yesterdayResult || JSON.stringify(yesterdayResult) !== JSON.stringify(data);
        if (changed) {
          writeYesterdayCache(user.id, getIstDate(), data);
          if (restoredFromCacheRef.current) {
            setYesterdayResult(data);
            setYesterdayVisible(true);
          } else {
            setYesterdayResult(data);
            setYesterdayVisible(false);
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                setYesterdayVisible(true);
              });
            });
          }
        }
      } catch {}
    };
    loadYesterday();
  }, [user]);

  const loadPoll = async () => {
    if (getCachedData(cacheKey) === undefined) setLoading(true);
    setError('');
    try {
      const data = await fetchCachedData(cacheKey, async () => (await api.get('/daily')).data);
      setPoll(data);
      setSelectedOption(data.myVote);
      setStreak(data.streak);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const lockInVote = async () => {
    if (voting || !poll || hasVoted || selectedOption === null) return;
    try {
      setVoting(true);
      setError('');
      const { data } = await api.post('/daily/vote', { optionIndex: selectedOption });
      setCachedData(cacheKey, data);
      setPoll(data);
      setSelectedOption(data.myVote);
      setStreak(data.streak);
      setAnimating(true);
      setAnimFade(false);
      setAnimProgress((data.results?.options || []).map(() => 0));
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimProgress((data.results?.options || []).map((o) => o.percentage));
          setAnimFade(true);
        });
      });
      setTimeout(() => setAnimating(false), 600);
      setJustVoted(true);
      const targetPct = data.results?.options?.[data.myVote]?.percentage;
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      if (targetPct !== undefined && !reducedMotion) {
        if (feedbackRafRef.current) cancelAnimationFrame(feedbackRafRef.current);
        setFeedbackPct(0);
        const start = performance.now();
        const delay = 300;
        const duration = 600;
        const step = (now) => {
          const elapsed = now - start;
          if (elapsed < delay) {
            feedbackRafRef.current = requestAnimationFrame(step);
            return;
          }
          const progress = Math.min(1, (elapsed - delay) / duration);
          setFeedbackPct(Math.round(targetPct * progress));
          if (progress < 1) {
            feedbackRafRef.current = requestAnimationFrame(step);
          } else {
            setFeedbackPct(null);
            feedbackRafRef.current = null;
          }
        };
        feedbackRafRef.current = requestAnimationFrame(step);
      } else {
        setFeedbackPct(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Something went wrong. Please try again.');
      if (err.response?.status === 409) {
        loadPoll();
      }
    } finally {
      setVoting(false);
    }
  };

  const handleShareDaily = async () => {
    if (!poll) return;
    const text = `${poll.question} What would you pick?`;
    const url = `${window.location.origin}/daily`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'What If', text, url });
      } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-16">
      <div className={poll && !loading ? 'pb-0 mb-0' : 'pb-8 mb-8'}>
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate font-heading text-lg text-[#F5F5F5]">
            {user?.name?.trim() ? `Hi, ${user.name.trim()}` : 'Hi'}
          </span>
          {!loading && (
            <span className="shrink-0 whitespace-nowrap border border-white/[0.08] px-2.5 py-1 font-mono rounded-[8px] text-[11px] uppercase tracking-widest">
              <span className="text-[#A1A1AA]">STREAK</span>{' '}
              <span className="text-[#f2a93b]">{streak}</span>{' '}
              <span className="text-[#A1A1AA]">{streak === 1 ? 'DAY' : 'DAYS'}</span>
            </span>
          )}
        </div>

        {yesterdayResult && !yesterdayDismissed && (
          <div
            className={`flex flex-col gap-[8px] mt-[16px] mb-[16px] px-[20px] py-[16px] bg-white/[0.02] border border-white/[0.04] rounded-md transition-all duration-300 ease-out ${yesterdayVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#f2a93b]">
                {yesterdayResult.label === 'YESTERDAY' ? "YESTERDAY'S RESULT" : 'LAST VOTE RESULT'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setYesterdayDismissed(true);
                  localStorage.setItem(`daily:yesterday-dismissed:${user.id}:${yesterdayResult.date}`, '1');
                }}
                className="text-[#A1A1AA]/60 hover:text-[#F5F5F5] transition shrink-0"
              >
                ✕
              </button>
            </div>
            <p className="font-body text-xs text-[#F5F5F5]/80 leading-none">
              {yesterdayResult.question}
            </p>
            {yesterdayResult.options[yesterdayResult.vote] && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="font-mono text-[10px] text-[#A1A1AA]/60">Your pick:</span>{' '}
                  <span className="font-mono text-[10px] text-[#F5F5F5]">
                    {yesterdayResult.options[yesterdayResult.vote].text}
                  </span>
                </div>
                <span className={`font-mono text-[10px] shrink-0 whitespace-nowrap text-[#f2a93b]`}>
                  {yesterdayResult.options[yesterdayResult.vote].rank === 1
                    ? `Your pick won · #${yesterdayResult.options[yesterdayResult.vote].rank} · ${yesterdayResult.options[yesterdayResult.vote].percentage}%`
                    : `Ranked #${yesterdayResult.options[yesterdayResult.vote].rank} · ${yesterdayResult.options[yesterdayResult.vote].percentage}%`}
                </span>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <>
            <div className="flex items-center justify-between gap-4 mt-4 mb-4">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-9 sm:h-12 w-full max-w-2xl" />
              <Skeleton className="h-9 sm:h-12 w-4/5 max-w-xl" />
            </div>
            <Skeleton className="h-4 w-80 max-w-full mt-4" />
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 mt-4 mb-4">
              <span className="font-mono text-xs uppercase tracking-widest text-[#f2a93b]">DAILY WHAT IF</span>
            </div>
            <h1 className="font-heading page-title font-bold text-[#F5F5F5]">
              {poll?.question || 'No daily question available'}
            </h1>
            {poll && (
              <p className="font-body text-sm text-[#A1A1AA] mt-4 grid">
                <span className={`col-start-1 row-start-1 ${hasVoted ? 'invisible' : ''}`} aria-hidden={hasVoted}>
                  One question for everyone, every day. Lock in your answer to see what might happen.
                </span>
                <span className={`col-start-1 row-start-1 ${!hasVoted ? 'invisible' : ''}`} aria-hidden={!hasVoted}>
                  Vote locked! See where your pick ranks tomorrow.
                </span>
              </p>
            )}
          </>
        )}
      </div>

      {error && (
        <div className="mb-6 border border-white/[0.08] p-4 font-body text-sm text-red-400">
          <p>{error}</p>
          <button type="button" onClick={loadPoll} className="mt-3 underline">Try again</button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full border border-white/[0.08]" />
          <Skeleton className="h-14 w-full border border-white/[0.08]" />
          <Skeleton className="h-14 w-full border border-white/[0.08]" />
          <Skeleton className="h-14 w-full border border-white/[0.08]" />
        </div>
      ) : poll && (
        <div className="mt-6">
          <section>
            <div className="space-y-2.5">
              {poll.options.map((option, index) => (
                <button
                  key={index}
                  type="button"
                  disabled={voting || hasVoted}
                  aria-pressed={activeOption === index}
                  onClick={() => setSelectedOption(index)}
                  className={`daily-poll-gradient daily-poll-option w-full border border-white/[0.2] bg-white/[0.03] px-5 py-[14px] min-h-[80px] sm:min-h-[68px] flex flex-col justify-center gap-[10px] text-left transition overflow-hidden ${hasVoted || voting ? 'cursor-default' : 'cursor-pointer'} ${activeOption === index ? '!border-[#f2a93b] bg-[#f2a93b]/5' : ''}`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-wrap items-center gap-3">
                      <span className="font-body text-sm text-[#F5F5F5]">{option.text}</span>
                      {hasVoted && poll.myVote === index && <span className="font-mono text-[10px] uppercase tracking-widest text-[#f2a93b] hidden sm:inline">YOUR VOTE</span>}
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-[6px] sm:gap-0">
                      {hasVoted && poll.myVote === index && (
                        <span className="sm:hidden font-mono text-[9px] leading-[12px] uppercase tracking-widest text-[#f2a93b]">
                          YOUR VOTE
                        </span>
                      )}
                      <span className={`font-mono text-xs leading-none sm:leading-normal text-[#A1A1AA] transition-opacity duration-600 ease-out motion-reduce:transition-none ${!hasVoted ? 'invisible' : (animating && !animFade ? 'opacity-0' : 'opacity-100')}`}>
                        {hasVoted ? `${poll.results?.options?.[index]?.votes ?? 0} votes · ${poll.results?.options?.[index]?.percentage ?? 0}%` : '0 votes · 0%'}
                      </span>
                    </div>
                  </div>
                  <div className={`h-1 w-full bg-[#F5F5F5]/10 ${!hasVoted ? 'hidden' : ''}`}>
                    <div className="h-full bg-[#f2a93b] rounded-full transition-[width] duration-600 ease-out motion-reduce:transition-none" style={{ width: `${(animating && animProgress ? animProgress[index] : (!hasVoted ? 0 : (poll.results?.options?.[index]?.percentage ?? 0)))}%` }} />
                  </div>
                </button>
              ))}
            </div>
            {!hasVoted && (
              <div className="mt-4 mb-[4px] flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={selectedOption === null || voting}
                  onClick={lockInVote}
                  className="inline-grid place-items-center whitespace-nowrap h-[40px] sm:h-[36px] px-[14px] py-0 !rounded-[8px] bg-[#f2a93b] hover:bg-[#d9922b] text-[#000000] font-body text-[11px] uppercase tracking-widest font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className={`col-start-1 row-start-1 ${voting ? 'invisible' : ''}`} aria-hidden={voting}>
                    Lock in my vote
                  </span>
                  <span className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 ${voting ? '' : 'invisible'}`} aria-hidden={!voting}>
                    <span className="w-[14px] h-[14px] rounded-full border-2 border-[#000000]/30 border-t-[#000000] animate-spin" aria-hidden="true" />
                    Locking...
                  </span>
                </button>
                <span className="font-body text-xs text-[#A1A1AA]">
                  You can&apos;t change it later.
                </span>
              </div>
            )}
          </section>

          {voteFeedback && (
            <p className={`mt-4 font-body text-sm text-[#E4E4E7] ${justVoted ? 'vote-feedback-enter' : 'vote-feedback-reload-enter'}`}>
              {voteFeedback}
            </p>
          )}
          {shareCopied && (
            <p className="mt-4 font-mono text-xs text-[#00ba7c] text-center">
              Copied
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-4">
            <p className="shrink-0 font-mono text-xs uppercase tracking-widest text-[#A1A1AA]">
              <span className="text-[#f2a93b]">TOTAL VOTES</span> <span className="font-semibold text-[#F5F5F5]">{poll.results.totalVotes}</span>{' '}
              <span className="ml-2 inline-flex items-center gap-1.5 align-middle" aria-label="Live poll">
                <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-[#22C55E] animate-pulse motion-reduce:animate-none" />
                <span className="text-[10px] font-semibold tracking-wider text-[#34D399]">LIVE</span>
              </span>
              <span className="font-body text-xs normal-case tracking-normal text-[#A1A1AA]/50"></span>
            </p>
            {hasVoted && (
              <button
                type="button"
                onClick={handleShareDaily}
                aria-label="Share"
                className="inline-flex items-center gap-1.5 h-[36px] min-w-0 shrink-0 text-[#A1A1AA] transition [@media(hover:hover)]:hover:text-[#fff]"
              >
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 2 11 13" />
                  <path d="M22 2l-7 20-4-9-9-4z" />
                </svg>
                <span>Share</span>
              </button>
            )}
          </div>

          <section className="mt-[28px] sm:mt-[40px] border border-white/[0.08] p-[20px]">
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-[#f2a93b]">
              WHAT MIGHT HAPPEN
            </h2>
            {!hasVoted ? (
              <p className="mt-3 w-full max-w-none font-body font-light text-[15px] leading-[1.6] text-[#A1A1AA]/50">
                Vote to see what might happen.
              </p>
            ) : voting && !poll.explanation ? (
              <div className="mt-3 space-y-3" aria-busy="true" aria-label="Loading explanation">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            ) : (
              <p className="mt-3 w-full max-w-none font-body font-light text-[15px] leading-[1.6] text-[#ffffff]">
                {poll.explanation}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default Home;


