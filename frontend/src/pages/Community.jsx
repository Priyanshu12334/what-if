import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Skeleton from '../components/Skeleton';

const MAX_POST_LENGTH = 150;
const MAX_COMMENT_LENGTH = 200;
const PREFIX = 'What if ';
const COMPOSER_PLACEHOLDERS = [
  'Thanos never snapped?',
  'Iron Man survived Endgame?',
  'Loki became an Avenger?',
  'the Moon disappeared tonight?',
  'gravity doubled for a day?',
  'humans never needed sleep?',
  'we found life on Mars?',
  'the Sun vanished for 8 minutes?',
  'you could visit the past once?',
  'time froze for everyone but you?',
  'dinosaurs never went extinct?',
  'AI started dreaming?'
];
const REACTIONS = [
  { key: 'fire', emoji: '🔥', label: 'Fire' },
  { key: 'mindblown', emoji: '🤯', label: 'Mind blown' },
  { key: 'laugh', emoji: '😂', label: 'Laugh' }
];

const commentsCache = new Map();
const COMMENTS_CACHE_PREFIX = 'communityComments:';

const getCommentsCache = (postId) => {
  if (commentsCache.has(postId)) return commentsCache.get(postId);
  try {
    const raw = localStorage.getItem(`${COMMENTS_CACHE_PREFIX}${postId}`);
    if (raw === null) return undefined;
    const comments = JSON.parse(raw);
    if (Array.isArray(comments)) {
      commentsCache.set(postId, comments);
      return comments;
    }
  } catch {}
  return undefined;
};

const setCommentsCache = (postId, comments) => {
  commentsCache.set(postId, comments);
  try {
    localStorage.setItem(`${COMMENTS_CACHE_PREFIX}${postId}`, JSON.stringify(comments));
  } catch {}
};

const formatRelativeTime = (dateValue) => {
  const diffSeconds = Math.max(0, Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000));
  if (diffSeconds < 60) return `${diffSeconds}s`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;
  return new Date(dateValue).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const getInitial = (name) => name?.trim()?.[0]?.toUpperCase() || '?';

const AVATAR_COLORS = [
  'bg-[#9A5B13]',
  'bg-[#2D5A7B]',
  'bg-[#3B6E52]',
  'bg-[#6D4C7D]',
  'bg-[#8C4A54]',
  'bg-[#4A6370]',
  'bg-[#7D6628]',
  'bg-[#52567A]'
];

const getAvatarColor = (userId) => {
  if (!userId) return AVATAR_COLORS[0];
  let hash = 0;
  const str = String(userId);
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

const Community = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const prefixRef = useRef(null);
  const replyRef = useRef(null);
  const composerRef = useRef(null);
  const [prefixWidth, setPrefixWidth] = useState(0);

  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showConnectingMessage, setShowConnectingMessage] = useState(false);
  const [animatingLikeId, setAnimatingLikeId] = useState(null);
  const [shareCopiedPostId, setShareCopiedPostId] = useState(null);
  const [showFab, setShowFab] = useState(false);
  const [openReportMenuPost, setOpenReportMenuPost] = useState(null);
  const [openReportMenuComment, setOpenReportMenuComment] = useState(null);
  const loadingTimer = useRef(null);
  const likeRequestRef = useRef({});
  const likeSeq = useRef(0);
  const [loadError, setLoadError] = useState('');
  const [likeErrors, setLikeErrors] = useState({});

  const [userText, setUserText] = useState('');
  const [composerPlaceholder] = useState(
    () => COMPOSER_PLACEHOLDERS[Math.floor(Math.random() * COMPOSER_PLACEHOLDERS.length)]
  );
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');
  const [remainingPosts, setRemainingPosts] = useState(null);

  const [myReactions, setMyReactions] = useState({});
  const [reactingKey, setReactingKey] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteModalError, setDeleteModalError] = useState('');
  const [reportingPostId, setReportingPostId] = useState(null);
  const [reportedPosts, setReportedPosts] = useState({});

  const [openComments, setOpenComments] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentsLoading, setCommentsLoading] = useState({});
  const [commentsLoadError, setCommentsLoadError] = useState({});
  const [replyTextByPost, setReplyTextByPost] = useState({});
  const [replyingPostId, setReplyingPostId] = useState(null);
  const [replyErrorByPost, setReplyErrorByPost] = useState({});
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [reportingCommentId, setReportingCommentId] = useState(null);
  const [reportedComments, setReportedComments] = useState({});

  useEffect(() => {
    const updatePrefix = () => {
      if (prefixRef.current) {
        setPrefixWidth(prefixRef.current.getBoundingClientRect().width + 8);
      }
    };
    updatePrefix();
    window.addEventListener('resize', updatePrefix);
    return () => window.removeEventListener('resize', updatePrefix);
  }, []);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 56), 140)}px`;
  }, [userText, prefixWidth]);

  useEffect(() => {
    let cached = null;
    try {
      const raw = localStorage.getItem('communityPosts');
      cached = raw ? JSON.parse(raw) : null;
    } catch {}

    if (cached?.length) {
      setPosts(cached);
      setLoading(false);
      const cachedReported = {};
      cached.forEach((p) => { if (p.reported) cachedReported[p._id] = true; });
      if (Object.keys(cachedReported).length) {
        setReportedPosts(cachedReported);
      }
    }

    fetchPosts(1, false, Boolean(cached?.length));
  }, []);

  useEffect(() => {
    if (loading) {
      setShowConnectingMessage(false);
      loadingTimer.current = setTimeout(() => setShowConnectingMessage(true), 5000);
    } else {
      clearTimeout(loadingTimer.current);
      loadingTimer.current = null;
      setShowConnectingMessage(false);
    }
    return () => clearTimeout(loadingTimer.current);
  }, [loading]);

  useEffect(() => {
    const update = () => setShowFab(window.scrollY > 200);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [user]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      let target = e.target;
      let inside = false;
      while (target && target !== document.documentElement) {
        if (target.getAttribute && target.getAttribute('data-report-menu') === 'true') {
          inside = true;
          break;
        }
        target = target.parentElement;
      }
      if (!inside) {
        setOpenReportMenuPost(null);
        setOpenReportMenuComment(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const fetchPosts = async (pageNum = 1, append = false, background = false) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else if (!background) {
        setLoading(true);
      }
      setLoadError('');
      const { data } = await api.get('/community', { params: { page: pageNum } });
      const nextPosts = Array.isArray(data) ? data : (data?.posts || []);
      setPosts((prev) => {
        if (!append) return nextPosts;
        const existingIds = new Set(prev.map((p) => p._id));
        return [...prev, ...nextPosts.filter((p) => !existingIds.has(p._id))];
      });
      setPage(pageNum);
      setHasMore(Boolean(data?.hasMore));
      const reportedMap = {};
      nextPosts.forEach((p) => { if (p.reported) reportedMap[p._id] = true; });
      if (Object.keys(reportedMap).length) {
        setReportedPosts((prev) => ({ ...prev, ...reportedMap }));
      }
      if (typeof data?.remainingPosts === 'number') {
        setRemainingPosts(data.remainingPosts);
      }
      if (!append) {
        try {
          localStorage.setItem('communityPosts', JSON.stringify(nextPosts));
        } catch {}
      }
    } catch {
      if (!background && posts.length === 0) {
        setLoadError('Could not load community posts. Please try again.');
      }
    } finally {
      if (append) {
        setLoadingMore(false);
      } else if (!background) {
        setLoading(false);
      }
    }
  };

  const persistLikeToCache = (postId, liked, likeCount) => {
    try {
      const raw = localStorage.getItem('communityPosts');
      const cached = raw ? JSON.parse(raw) : [];
      if (Array.isArray(cached) && cached.length) {
        localStorage.setItem(
          'communityPosts',
          JSON.stringify(
            cached.map((p) =>
              p._id === postId ? { ...p, liked, likeCount } : p
            )
          )
        );
      }
    } catch {}
  };

  const scrollToComposer = () => {
    window.scrollTo(0, 0);
    inputRef.current?.focus({ preventScroll: true });
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!user || posting || remainingPosts === 0 || !isPostValid) return;
    const trimmed = userText.trim();
    if (!trimmed) return;

    const fullText = /^what\s*if\b/i.test(trimmed) ? trimmed : `${PREFIX}${trimmed}`;
    if (fullText.length > MAX_POST_LENGTH) {
      setPostError(`Text must be ${MAX_POST_LENGTH} characters or less.`);
      return;
    }

    try {
      setPosting(true);
      setPostError('');
      const { data } = await api.post('/community', { text: fullText });
      setPosts((prev) => [data, ...prev]);
      if (typeof data?.remainingPosts === 'number') {
        setRemainingPosts(data.remainingPosts);
      }
      setUserText('');
    } catch (err) {
      if (typeof err.response?.data?.remainingPosts === 'number') {
        setRemainingPosts(err.response.data.remainingPosts);
      } else if (err.response?.status === 429) {
        setRemainingPosts(0);
      }
      setPostError(err.response?.data?.error || err.message || 'Could not submit your post.');
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const post = posts.find((p) => p._id === postId);
    if (!post) return;

    const requestId = ++likeSeq.current;
    likeRequestRef.current[postId] = requestId;

    const wasLiked = post.liked;
    const nextLiked = !wasLiked;
    const nextCount = Math.max(0, (post.likeCount ?? 0) + (nextLiked ? 1 : -1));

    setLikeErrors((prev) => ({ ...prev, [postId]: undefined }));
    setPosts((prev) =>
      prev.map((p) =>
        p._id === postId ? { ...p, liked: nextLiked, likeCount: nextCount } : p
      )
    );
    persistLikeToCache(postId, nextLiked, nextCount);

    setAnimatingLikeId(postId);
    setTimeout(() => setAnimatingLikeId(null), 450);

    try {
      const { data } = await api.post(`/community/${postId}/react`);
      if (likeRequestRef.current[postId] !== requestId) return;
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId
            ? { ...p, liked: Boolean(data.liked), likeCount: data.likeCount ?? nextCount }
            : p
        )
      );
      persistLikeToCache(postId, Boolean(data.liked), data.likeCount ?? nextCount);
    } catch (err) {
      if (likeRequestRef.current[postId] !== requestId) return;
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId ? { ...p, liked: wasLiked, likeCount: post.likeCount ?? 0 } : p
        )
      );
      persistLikeToCache(postId, wasLiked, post.likeCount ?? 0);
      setLikeErrors((prev) => ({
        ...prev,
        [postId]: err.response?.data?.error || err.message || 'Could not update like.'
      }));
      setTimeout(() => setLikeErrors((prev) => ({ ...prev, [postId]: undefined })), 4000);
    }
  };
  const handleSharePost = async (postId) => {
    const post = posts.find((p) => p._id === postId);
    if (!post) return;
    const url = `${window.location.origin}/community`;
    const text = post.text;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'What If', text, url });
      } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setShareCopiedPostId(postId);
      setTimeout(() => setShareCopiedPostId(null), 2000);
    } catch {}
  };
  const handleReportPost = async (postId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (reportingPostId || reportedPosts[postId]) return;

    try {
      setReportingPostId(postId);
      setLoadError('');
      const { data } = await api.post(`/community/${postId}/report`);
      if ((data.reportCount ?? 0) >= 3) {
        setPosts((prev) => prev.filter((post) => post._id !== postId));
      } else {
        setReportedPosts((prev) => ({ ...prev, [postId]: true }));
      }
    } catch (err) {
      if (err.response?.status === 409) {
        setReportedPosts((prev) => ({ ...prev, [postId]: true }));
      } else {
        setLoadError(err.response?.data?.error || err.message || 'Could not report post.');
      }
    } finally {
      setReportingPostId(null);
    }
  };

  const handleDelete = async (postId) => {
    if (!user || deletingId) return false;
    try {
      setDeletingId(postId);
      setDeleteModalError('');
      await api.delete(`/community/${postId}`);
      setPosts((prev) => prev.filter((post) => post._id !== postId));
      return true;
    } catch (err) {
      setDeleteModalError(err.response?.data?.error || 'Could not delete post. Please try again.');
      return false;
    } finally {
      setDeletingId(null);
    }
  };

  const updateCommentsCache = (postId, updater) => {
    const nextComments = updater(getCommentsCache(postId) ?? []);
    setCommentsCache(postId, nextComments);
    setCommentsByPost((prev) => ({ ...prev, [postId]: nextComments }));
  };

  const fetchCommentsForPost = async (postId) => {
    const cached = getCommentsCache(postId);
    const hasCache = cached !== undefined;
    const snapshot = cached ?? [];

    if (hasCache) {
      setCommentsByPost((prev) => ({ ...prev, [postId]: cached }));
    }

    try {
      if (!hasCache) {
        setCommentsLoading((prev) => ({ ...prev, [postId]: true }));
      }
      setCommentsLoadError((prev) => ({ ...prev, [postId]: '' }));
      const { data } = await api.get(`/community/${postId}/comments`);
      const comments = Array.isArray(data) ? data : [];
      const current = getCommentsCache(postId) ?? [];
      const currentIds = new Set(current.map((comment) => comment._id));
      const added = current.filter(
        (comment) => !snapshot.some((oldComment) => oldComment._id === comment._id)
      );
      const removedIds = new Set(
        snapshot
          .filter((comment) => !currentIds.has(comment._id))
          .map((comment) => comment._id)
      );
      const merged = [
        ...comments.filter((comment) => !removedIds.has(comment._id)),
        ...added.filter((comment) =>
          !comments.some((oldComment) => oldComment._id === comment._id)
        ),
      ];
      setCommentsCache(postId, merged);
      setCommentsByPost((prev) => ({ ...prev, [postId]: merged }));
      const commentReportedMap = {};
      merged.forEach((c) => { if (c.reported) commentReportedMap[c._id] = true; });
      if (Object.keys(commentReportedMap).length) {
        setReportedComments((prev) => ({ ...prev, ...commentReportedMap }));
      }
    } catch {
      if (!hasCache) {
        setCommentsLoadError((prev) => ({
          ...prev,
          [postId]: 'Could not load comments. Please try again.'
        }));
      }
    } finally {
      if (!hasCache) {
        setCommentsLoading((prev) => ({ ...prev, [postId]: false }));
      }
    }
  };

  const toggleComments = async (postId) => {
    const nextOpen = !openComments[postId];
    setOpenComments((prev) => ({ ...prev, [postId]: nextOpen }));
    if (nextOpen) {
      await fetchCommentsForPost(postId);
      replyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleReplySubmit = async (e, postId) => {
    e.preventDefault();
    if (!user || replyingPostId) return;
    const text = (replyTextByPost[postId] || '').trim();
    if (!text) return;

    try {
      setReplyingPostId(postId);
      setReplyErrorByPost((prev) => ({ ...prev, [postId]: '' }));
      const { data } = await api.post(`/community/${postId}/comments`, { text });
      updateCommentsCache(postId, (comments) => [...comments, data]);
      setPosts((prev) =>
        prev.map((post) =>
          post._id === postId
            ? { ...post, commentCount: (post.commentCount ?? 0) + 1 }
            : post
        )
      );
      setReplyTextByPost((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setReplyErrorByPost((prev) => ({
        ...prev,
        [postId]: err.response?.data?.error || err.message || 'Could not post comment.'
      }));
    } finally {
      setReplyingPostId(null);
    }
  };

  const handleReportComment = async (postId, commentId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (reportingCommentId || reportedComments[commentId]) return;

    try {
      setReportingCommentId(commentId);
      setReplyErrorByPost((prev) => ({ ...prev, [postId]: '' }));
      await api.post(`/community/comments/${commentId}/report`);
      setReportedComments((prev) => ({ ...prev, [commentId]: true }));
    } catch (err) {
      if (err.response?.status === 409) {
        setReportedComments((prev) => ({ ...prev, [commentId]: true }));
      } else {
        setReplyErrorByPost((prev) => ({
          ...prev,
          [postId]: err.response?.data?.error || err.message || 'Could not report comment.'
        }));
      }
    } finally {
      setReportingCommentId(null);
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    if (!user || deletingCommentId) return false;
    try {
      setDeletingCommentId(commentId);
      setDeleteModalError('');
      await api.delete(`/community/comments/${commentId}`);
      updateCommentsCache(postId, (comments) =>
        comments.filter((comment) => comment._id !== commentId)
      );
      setPosts((prev) =>
        prev.map((post) =>
          post._id === postId
            ? { ...post, commentCount: Math.max(0, (post.commentCount ?? 0) - 1) }
            : post
        )
      );
      return true;
    } catch (err) {
      setDeleteModalError(err.response?.data?.error || 'Could not delete comment. Please try again.');
      return false;
    } finally {
      setDeletingCommentId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const ok =
      deleteTarget.type === 'post'
        ? await handleDelete(deleteTarget.postId)
        : await handleDeleteComment(deleteTarget.postId, deleteTarget.commentId);
    if (ok) {
      setDeleteTarget(null);
      setDeleteModalError('');
    }
  };

  const afterPrefix = userText.trim().replace(/^what\s*if\b/i, '').trim();
  const isPostValid = /\S/u.test(afterPrefix);

  return (
    <div className="max-w-3xl mx-auto min-h-[calc(100vh-4rem)] sm:border-x sm:border-white/[0.08] bg-[#000000] text-left">
      {/* Compact Sticky Header */}
      <header className="sticky top-16 z-30 border-b border-white/[0.08] bg-[#000000]/85 backdrop-blur-md px-4 sm:px-5 py-3.5">
        <h1 className="font-heading text-lg font-bold text-[#F5F5F5] tracking-tight">
          Community
        </h1>
      </header>

      {/* Composer */}
      <section ref={composerRef} className="border-b border-white/[0.08] px-4 sm:px-5 py-4">
        {!user ? (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="font-body text-sm text-[#A1A1AA]">
               Log in to share a what-if with the community.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center !rounded-lg bg-[#f2a93b] hover:bg-[#d9922b] text-[#000000] px-4 py-2 font-body text-xs uppercase tracking-widest font-semibold transition shrink-0 self-start sm:self-auto"
            >
              Login to post
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePostSubmit}>
            <div className="flex gap-3">
              <div
                aria-hidden="true"
                className={`w-[36px] h-[36px] !rounded-full ${getAvatarColor(user.id || user._id)} text-white font-heading font-bold text-sm flex items-center justify-center shrink-0 mt-0.5`}
              >
                {getInitial(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div
                  onClick={() => inputRef.current?.focus()}
                  className="relative cursor-text"
                >
                  <div className="pointer-events-none absolute left-0 top-1.5 flex items-baseline gap-2">
                    <span
                      ref={prefixRef}
                      className="select-none font-heading text-base font-medium leading-7 text-[#ece8df]/90 whitespace-pre"
                    >
                      What if
                    </span>
                    {!userText && (
                      <span className="text-base leading-7 text-[#A1A1AA]/50">
                        {composerPlaceholder}
                      </span>
                    )}
                  </div>
                    <textarea
                    ref={inputRef}
                    rows={1}
                    maxLength={142}
                    aria-label="What if scenario"
                    value={userText}
                    disabled={remainingPosts === 0}
                    onChange={(e) => {
                      setUserText(e.target.value);
                      if (postError) setPostError('');
                    }}
                    style={{ textIndent: prefixWidth ? `${prefixWidth}px` : undefined }}
                    className="w-full min-h-[56px] max-h-[140px] overflow-x-hidden bg-transparent text-[#F5F5F5] text-base focus:outline-none font-body resize-none leading-7 py-1.5 px-0 m-0 border-0 outline-none rounded-none break-words disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="mt-2 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    {remainingPosts === 0 ? (
                      <span className="font-body text-xs text-[#A1A1AA]">
                        Daily limit reached. Come back tomorrow.
                      </span>
                    ) : remainingPosts !== null && remainingPosts <= 2 ? (
                      <span className="font-mono text-xs text-[#A1A1AA]">
                        {remainingPosts} {remainingPosts === 1 ? 'post' : 'posts'} left today
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3 ml-auto">
                    {remainingPosts !== 0 && (
                      <span className="font-mono text-xs text-[#A1A1AA] tracking-wider">
                        {userText.length}/142
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={posting || !isPostValid || remainingPosts === 0}
                      className="inline-flex items-center justify-center !rounded-full bg-[#f2a93b] hover:bg-[#d9922b] text-[#000000] h-9 px-5 font-body text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {posting ? 'Posting…' : 'Post'}
                    </button>
                  </div>
                </div>

                {postError && remainingPosts !== 0 && (
                  <p className="mt-2 font-mono text-xs text-red-400">
                    {postError}
                  </p>
                )}
              </div>
            </div>
          </form>
        )}
      </section>

      {loadError && (
        <div className="border-b border-white/[0.08] px-4 sm:px-5 py-4 font-body text-sm text-red-400 text-center">
          <p>Couldn't load posts.</p>
          <button
            type="button"
            onClick={() => fetchPosts(1, false)}
            className="mt-2 font-mono text-xs uppercase tracking-widest underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Feed */}
      {loading ? (
        <div className="px-4 sm:px-5">
          {showConnectingMessage && (
            <p className="pt-4 font-mono text-xs text-[#A1A1AA]/60">
              Connecting to server, this can take a moment…
            </p>
          )}
          <div className="divide-y divide-white/[0.08] border-b border-white/[0.08]">
            {[0, 1, 2].map((index) => (
              <article key={index} className="px-4 sm:px-5 py-4">
                <div className="flex gap-3">
                  <div className="h-[36px] w-[36px] shrink-0 !rounded-full bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="h-3.5 w-24 shrink-0 bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                      <div className="h-3 w-14 shrink-0 bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                    </div>
                    <div className="mt-1 space-y-1.5">
                      <div className="h-3 w-full bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                      <div className="h-3 w-5/6 bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                    </div>
                    <div className="mt-3 flex items-center gap-6 -ml-3">
                      <div className="inline-flex h-8 min-w-8 items-center justify-center !rounded-[16px] bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                      <div className="inline-flex h-8 min-w-8 items-center justify-center !rounded-[16px] bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                      <div className="inline-flex h-8 min-w-8 items-center justify-center !rounded-[16px] bg-[#F5F5F5]/10 motion-safe:animate-pulse" />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : loadError ? null : posts.length === 0 ? (
        <div className="px-4 sm:px-5 py-16 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-[#A1A1AA]">
            No posts yet. Be the first!
          </p>
        </div>
      ) : (
        <>
          {shareCopiedPostId && (
            <div className="px-4 sm:px-5 py-2 text-center">
              <span className="font-mono text-xs text-[#00ba7c]">Copied</span>
            </div>
          )}
          <div className="divide-y divide-white/[0.08] border-b border-white/[0.08]">
          {posts.map((post) => {
            const canDelete = Boolean(
              user &&
              (post.isOwner === true ||
                String(post.authorId ?? post.user?._id ?? post.user ?? post.userId ?? post.ownerId ?? '') === String(user.id))
            );
            const isPostOwner = Boolean(
              user &&
              (post.isOwner === true ||
                String(post.authorId ?? post.user?._id ?? post.user ?? post.userId ?? post.ownerId ?? '') === String(user.id))
            );
            const activeReaction =
              myReactions[post._id] !== undefined ? myReactions[post._id] : post.myReaction;
            const isExpanded = Boolean(openComments[post._id]);

            return (
              <article
                key={post._id}
                className="px-4 sm:px-5 py-4 transition-colors duration-150 hover:bg-white/[0.02]"
              >
                <div className="flex gap-3">
                  <div
                    aria-hidden="true"
                    className={`w-[36px] h-[36px] !rounded-full ${getAvatarColor(post.authorId)} text-white font-heading font-bold text-sm flex items-center justify-center shrink-0 mt-0.5`}
                  >
                    {getInitial(post.authorFirstName)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-heading text-sm font-semibold text-[#F5F5F5] truncate">
                          {post.authorFirstName}
                        </span>
                        {canDelete && (
                          <span className="font-mono text-[10px] text-[#A1A1AA] bg-white/[0.06] px-1.5 py-0.5 rounded shrink-0">
                            You
                          </span>
                        )}
                        <span className="text-[#A1A1AA] text-xs">·</span>
                        <span className="font-mono text-xs text-[#A1A1AA] shrink-0">
                          {formatRelativeTime(post.createdAt)}
                        </span>
                      </div>
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteModalError('');
                            setDeleteTarget({ type: 'post', postId: post._id });
                          }}
                          disabled={deletingId === post._id}
                          title="Delete post"
                          aria-label="Delete post"
                          className="flex h-7 w-7 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-[#F5F5F5]/50 hover:text-[#ff6b6b] transition disabled:opacity-50 rounded-none cursor-pointer focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f2a93b]"
                          style={{ borderRadius: 0 }}
                        >
                          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14m-10 4v6m4-6v6" />
                          </svg>
                        </button>
                      ) : (
                        <div
                          data-report-menu="true"
                          className="relative shrink-0"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenReportMenuPost(
                              openReportMenuPost === post._id ? null : post._id
                            )}
                            aria-label="More options"
                            className="inline-flex items-center justify-center gap-1.5 h-8 min-w-8 px-2 rounded-full transition-colors text-[#71767b] [@media(hover:hover)]:hover:bg-white/10 [@media(hover:hover)]:hover:text-[#F5F5F5]"
                          >
                            <svg
                              aria-hidden="true"
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.75"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <circle cx="12" cy="12" r="1" />
                              <circle cx="17" cy="12" r="1" />
                              <circle cx="7" cy="12" r="1" />
                            </svg>
                          </button>
                          {openReportMenuPost === post._id && (
                                           <div className="absolute right-0 mt-2 w-max whitespace-nowrap rounded-md border border-white/[0.08] bg-[#0D0D0D] p-1 shadow-lg z-50">
                                             {isPostOwner && (
                                               <button
                                                 type="button"
                                                 onClick={(e) => {
                                                   e.stopPropagation();
                                                   setDeleteModalError('');
                                                   setDeleteTarget({
                                                     type: 'comment',
                                                     postId: post._id,
                                                     commentId: comment._id
                                                   });
                                                   setOpenReportMenuComment(null);
                                                 }}
                                                 className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left whitespace-nowrap text-[#F5F5F5] hover:bg-[#f87171]/10 hover:text-[#f87171]"
                                               >
                                                 <span className="font-medium text-[10px] tracking-wider">
                                                   Delete comment
                                                 </span>
                                               </button>
                                             )}
                                             <button
                                type="button"
                                disabled={
                                  reportingPostId === post._id ||
                                  Boolean(reportedPosts[post._id])
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReportPost(post._id);
                                  setOpenReportMenuPost(null);
                                }}
                                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left whitespace-nowrap ${
                                  reportedPosts[post._id]
                                    ? 'text-[#71767b] disabled:opacity-100 disabled:cursor-default'
                                    : 'text-[#F5F5F5] hover:bg-[#f87171]/10 hover:text-[#f87171] disabled:opacity-50 disabled:cursor-not-allowed'
                                }`}
                              >
                                <span className="font-medium text-[10px] tracking-wider">
                                  {reportedPosts[post._id] ? 'Reported' : 'Report post'}
                                                </span>
                                              </button>
                                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <h2 className="mt-1 font-heading text-base sm:text-[17px] font-medium text-[#F5F5F5] leading-snug break-words">
                      {post.text}
                    </h2>

                    <div className="mt-3 flex items-center gap-6 -ml-3">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleComments(post._id)}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="inline-flex items-center justify-center gap-1.5 h-8 min-w-[48px] px-2 !rounded-[16px] transition-colors text-[#A1A1AA] [@media(hover:hover)]:hover:bg-[#1D9BF0]/15 [@media(hover:hover)]:hover:text-[#1D9BF0]"
                      >
                        <svg
                          aria-hidden="true"
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                        {(post.commentCount ?? 0) > 0 && <span className="tabular-nums">{post.commentCount}</span>}
                      </button>

                      <button
                        type="button"
                        aria-label="Like"
                        onClick={() => handleLike(post._id)}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className={`inline-flex items-center justify-center gap-1.5 h-8 min-w-[48px] px-2 !rounded-[16px] transition-colors ${post.liked ? 'text-[#F91880]' : 'text-[#A1A1AA]'} [@media(hover:hover)]:hover:bg-[#F91880]/10 [@media(hover:hover)]:hover:text-[#F91880]`}
                      >
                        <svg
                          aria-hidden="true"
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill={post.liked ? '#F91880' : 'none'}
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={animatingLikeId === post._id && post.liked ? 'animate-heart-burst' : ''}
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                        {(post.likeCount ?? 0) > 0 && (
                          <span className={`tabular-nums ${animatingLikeId === post._id ? 'animate-count-pop' : ''}`}>
                            {post.likeCount}
                          </span>
                        )}
                      </button>
                      {likeErrors[post._id] && (
                        <span className="font-mono text-xs text-red-400 leading-none">
                          {likeErrors[post._id]}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label="Share"
                        onClick={() => handleSharePost(post._id)}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="inline-flex items-center justify-center gap-1.5 h-8 min-w-8 px-2 rounded-full transition-colors text-[#A1A1AA] [@media(hover:hover)]:hover:bg-[#00ba7c]/10 [@media(hover:hover)]:hover:text-[#00ba7c]"
                      >
                        <svg
                          aria-hidden="true"
                          width="15"
                          height="15"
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
                      </button>
                    </div>

                    {/* Replies Thread */}
                    {isExpanded && (
                      <div ref={replyRef} className="mt-3 pt-3 border-l border-l-white/[0.12] pl-3.5 space-y-3 transition-opacity duration-200">
                        {commentsLoading[post._id] ? (
                          <div className="space-y-2.5 py-1">
                            <Skeleton className="h-3.5 w-1/3" />
                            <Skeleton className="h-4 w-5/6" />
                          </div>
                        ) : commentsLoadError[post._id] ? (
                          <div className="py-1 font-body text-xs text-red-400">
                            <p>{commentsLoadError[post._id]}</p>
                            <button
                              type="button"
                              onClick={() => fetchCommentsForPost(post._id)}
                              className="mt-1 font-mono uppercase tracking-widest underline cursor-pointer"
                            >
                              Try again
                            </button>
                          </div>
                        ) : (commentsByPost[post._id] || []).length === 0 ? (
                          <p className="py-1 font-mono text-xs text-[#A1A1AA]">
                            No comments yet.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {(commentsByPost[post._id] || []).map((comment) => (
                              <div key={comment._id} className="flex gap-2.5">
                                <div
                                  aria-hidden="true"
                                  className={`w-[28px] h-[28px] !rounded-full ${getAvatarColor(comment.authorId)} text-white font-heading font-semibold text-xs flex items-center justify-center shrink-0 mt-0.5`}
                                >
                                  {getInitial(comment.authorFirstName)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="font-heading text-xs font-semibold text-[#F5F5F5] truncate">
                                        {comment.authorFirstName}
                                      </span>
                                      {comment.isOwner && (
                                        <span className="font-mono text-[10px] text-[#A1A1AA] bg-white/[0.06] px-1.5 py-0.5 rounded shrink-0">
                                          You
                                        </span>
                                      )}
                                      <span className="text-[#A1A1AA] text-[11px]">·</span>
                                      <span className="font-mono text-[11px] text-[#A1A1AA] shrink-0">
                                        {formatRelativeTime(comment.createdAt)}
                                      </span>
                                    </div>
                                    {comment.isOwner ? (
                                      <button
                                        type="button"
                                        disabled={deletingCommentId === comment._id}
                                        onClick={() => {
                                          setDeleteModalError('');
                                          setDeleteTarget({
                                            type: 'comment',
                                            postId: post._id,
                                            commentId: comment._id
                                          });
                                        }}
                                        title="Delete comment"
                                        aria-label="Delete comment"
                                        className="flex h-6 w-6 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-[#F5F5F5]/50 hover:text-[#ff6b6b] transition disabled:opacity-50 rounded-none cursor-pointer focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f2a93b]"
                                        style={{ borderRadius: 0 }}
                                      >
                                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14m-10 4v6m4-6v6" />
                                        </svg>
                                      </button>
                                    ) : (
                                      <div
                                        data-report-menu="true"
                                        className="relative shrink-0"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => setOpenReportMenuComment(
                                            openReportMenuComment === comment._id ? null : comment._id
                                          )}
                                          aria-label="More options"
                                        className="inline-flex items-center justify-center gap-1.5 h-8 min-w-8 px-2 rounded-full transition-colors text-[#71767b] [@media(hover:hover)]:hover:bg-white/10 [@media(hover:hover)]:hover:text-[#F5F5F5]"
                                      >
                                        <svg
                                          aria-hidden="true"
                                          width="18"
                                          height="18"
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          strokeWidth="1.75"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        >
                                          <circle cx="12" cy="12" r="1" />
                                          <circle cx="17" cy="12" r="1" />
                                          <circle cx="7" cy="12" r="1" />
                                        </svg>
                                      </button>
                                        {openReportMenuComment === comment._id && (
                                          <div className="absolute right-0 mt-2 w-max whitespace-nowrap rounded-md border border-white/[0.08] bg-[#0D0D0D] p-1 shadow-lg z-50">
                                            <button
                                              type="button"
                                              disabled={
                                                reportingCommentId === comment._id ||
                                                Boolean(reportedComments[comment._id])
                                              }
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleReportComment(post._id, comment._id);
                                                setOpenReportMenuComment(null);
                                              }}
                                              className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left whitespace-nowrap ${
                                                reportedComments[comment._id]
                                                  ? 'text-[#71767b] disabled:opacity-100 disabled:cursor-default'
                                                  : 'text-[#F5F5F5] hover:bg-[#f87171]/10 hover:text-[#f87171] disabled:opacity-50 disabled:cursor-not-allowed'
                                              }`}
                                            >
                                              <span className="font-medium text-[10px] tracking-wider">
                                                {reportedComments[comment._id] ? 'Reported' : 'Report comment'}
                                              </span>
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  <p className="mt-0.5 font-body text-sm text-[#E4E4E7] break-words">
                                    {comment.text}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="pt-1">
                          {!user ? (
                            <Link
                              to="/login"
                              className="font-mono text-xs uppercase tracking-widest text-[#f2a93b] no-underline hover:no-underline focus:no-underline active:no-underline hover:text-[#FFB52E]"
                            >
                              Login to comment
                            </Link>
                          ) : (
                            <form onSubmit={(e) => handleReplySubmit(e, post._id)}>
                              <div className="flex gap-2.5">
                                <div
                                  aria-hidden="true"
                                  className={`w-[28px] h-[28px] !rounded-full ${getAvatarColor(user.id || user._id)} text-white font-heading font-bold text-xs flex items-center justify-center shrink-0 mt-0.5`}
                                >
                                  {getInitial(user.name)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <input
                                    type="text"
                                    maxLength={MAX_COMMENT_LENGTH}
                                    placeholder="Post your reply"
                                    aria-label="Post your reply"
                                    value={replyTextByPost[post._id] || ''}
                                    onChange={(e) =>
                                      setReplyTextByPost((prev) => ({
                                        ...prev,
                                        [post._id]: e.target.value
                                      }))
                                    }
                                    className="w-full bg-transparent border-0 px-0 py-1.5 text-base text-[#F5F5F5] placeholder-[#A1A1AA] font-body focus:outline-none transition"
                                  />
                                  <div className="border-t border-white/[0.08] mt-1" />
                                  <div className="mt-4 flex items-center justify-end gap-3">
                                    <span className="font-mono text-[11px] text-[#A1A1AA] tracking-wider">
                                      {(replyTextByPost[post._id] || '').length}/{MAX_COMMENT_LENGTH}
                                    </span>
                                    <button
                                      type="submit"
                                      disabled={
                                        replyingPostId === post._id ||
                                        !(replyTextByPost[post._id] || '').trim()
                                      }
                                      className="inline-flex items-center justify-center !rounded-full bg-[#1D9BF0] hover:bg-[#1a8cd8] text-white h-8 px-3 font-body text-xs font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
                                    >
                                      {replyingPostId === post._id ? 'Replying…' : 'Reply'}
                                    </button>
                                  </div>
                                  {replyErrorByPost[post._id] && (
                                    <span className="font-mono text-xs text-red-400">
                                      {replyErrorByPost[post._id]}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </form>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        </>
      )}

      {!loading && hasMore && (
        <div className="py-6 flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => fetchPosts(page + 1, true)}
            className="bg-transparent border-0 p-0 font-mono text-xs uppercase tracking-widest text-[#f2a93b] hover:text-[#f6be66] transition disabled:opacity-50 cursor-pointer"
          >
            {loadingMore ? 'Loading…' : 'Show more'}
          </button>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!deletingId && !deletingCommentId) {
              setDeleteTarget(null);
              setDeleteModalError('');
            }
          }}
        >
          <div
            className="modal-card relative w-full max-w-md border border-white/[0.08] bg-[#0D0D0D] p-6 text-left sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-modal-title" className="mb-3 font-heading text-xl font-bold text-[#F5F5F5]">
              {deleteTarget.type === 'post' ? 'Delete this post?' : 'Delete this comment?'}
            </h2>
            <p className="font-body text-sm text-[#A1A1AA] mb-6">
              {deleteTarget.type === 'post'
                ? 'This will permanently remove your post and its comments.'
                : 'This will permanently remove your comment.'}
            </p>
            {deleteModalError && (
              <p className="mb-4 font-mono text-xs text-red-400">
                {deleteModalError}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={Boolean(deletingId || deletingCommentId)}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteModalError('');
                }}
                className="inline-flex items-center justify-center h-9 py-0 w-full rounded-lg border border-white/[0.08] text-[#F5F5F5]/80 hover:text-[#F5F5F5] px-5 font-body text-[11px] uppercase tracking-widest font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId || deletingCommentId)}
                onClick={confirmDelete}
                className="inline-flex items-center justify-center gap-2 h-9 py-0 w-full rounded-lg bg-[#e5484d] hover:bg-[#e64046] text-white px-5 font-body text-[11px] uppercase tracking-widest font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deletingId || deletingCommentId ? (
                  <>
                    <span className="w-[14px] h-[14px] rounded-full border-2 border-white/30 border-t-white animate-spin" aria-hidden="true" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {user && showFab && (
        <button
          type="button"
          onClick={scrollToComposer}
          aria-label="New post"
          className="fixed bottom-6 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#f2a93b] text-black shadow-lg sm:hidden"
        >
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default Community;
