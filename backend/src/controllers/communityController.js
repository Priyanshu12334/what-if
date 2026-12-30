import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import CommunityPost from '../models/CommunityPost.js';
import CommunityUsage from '../models/CommunityUsage.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';

const MAX_POST_LENGTH = 150;
const MAX_COMMENT_LENGTH = 200;
const DAILY_POST_LIMIT = 5;
const DAILY_COMMENT_LIMIT = 20;
const VALID_REACTIONS = new Set(['fire', 'mindblown', 'laugh']);
const LINK_PATTERN = /(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|org|net|io|co|in|app|dev|xyz|me|gg|ly|to|tv|ai|edu|gov|info|biz)(?:\/|\b))/i;
const DEVANAGARI_BAD_WORD_PATTERN = /(?<![\u0900-\u097F])(?:लंड|लौड़ा|लौडा|लोड़ा|लोडा|लौड़े|लौडे|लवड़ा|लवडा|चूत|चूतिया|चूतिये|गांड|गांडू|भोसड़ी|भोसड़ीके|भोसडी|भोसडीके|मादरचोद|बहनचोद|भेनचोद|रंडी|हरामी|सेक्स|पोर्न|चोद|चोदू)(?![\u0900-\u097F])/;

const BAD_WORDS = new Set([
  'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'cock', 'cunt', 'whore', 'slut', 'motherfucker',
  'penis', 'vagina', 'breasts', 'rape', 'nude', 'nudes', 'blowjob', 'cum',
  'nsfw', 'onlyfans', 'sexy', 'horny',
  'lund', 'lauda', 'lawda', 'loda', 'lodu', 'chut', 'chutiya', 'chutiye', 'chutiyapa',
  'gand', 'gandu', 'bhosdi', 'bhosdike', 'bhosda', 'bsdk',
  'madarchod', 'behenchod', 'bhenchod', 'mc', 'bc', 'bkl', 'mkc',
  'randi', 'harami', 'kamina', 'kamine', 'kuta', 'kute', 'kutiya', 'chodu', 'chod',
  'sex', 'porn'
]);

const DOUBLE_LETTER_BAD_PATTERNS = [
  /^a+s{2,}$/,
  /^a+s{2,}h+o+l+e+$/,
  /^b+o{2,}b+s+$/,
  /^n+i+p{2,}l+e+$/,
  /^p+u+s{2,}y+$/,
  /^m{2,}s+$/,
  /^x{3,}$/
];

const normalizeLeet = (word, oneAs = 'i') =>
  word
    .replace(/0/g, 'o')
    .replace(/1/g, oneAs)
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's');

const collapseRepeats = (word) => word.replace(/(.)\1+/g, '$1');

const hasBadWords = (text) => {
  if (DEVANAGARI_BAD_WORD_PATTERN.test(text)) return true;

  const collapsedSpaced = text.replace(
    /(?<![a-z0-9@$])[a-z0-9@$](?:[\s._*-]+[a-z0-9@$])+(?![a-z0-9@$])/gi,
    (match) => match.replace(/[\s._*-]+/g, '')
  );

  const tokens = collapsedSpaced.toLowerCase().match(/[a-z0-9@$]+/g) || [];
  const hasSingleBadWord = tokens.some((token) => {
    const leetI = normalizeLeet(token, 'i');
    const leetL = normalizeLeet(token, 'l');
    return (
      BAD_WORDS.has(collapseRepeats(leetI)) ||
      BAD_WORDS.has(collapseRepeats(leetL)) ||
      DOUBLE_LETTER_BAD_PATTERNS.some((pattern) => pattern.test(leetI) || pattern.test(leetL))
    );
  });
  if (hasSingleBadWord) return true;

  for (let i = 0; i < tokens.length - 1; i += 1) {
    const first = collapseRepeats(normalizeLeet(tokens[i], 'i'));
    const secondRaw = normalizeLeet(tokens[i + 1], 'i');
    const second = collapseRepeats(secondRaw);
    if (first === 'leaked' && second === 'video') return true;
    if (first === 'viral' && /^m{2,}s+$/.test(secondRaw)) return true;
  }

  return false;
};

const getOptionalUserId = (req) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET)?.id || null;
  } catch {
    return null;
  }
};

const getDateKey = (date = new Date()) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const reserveCommunitySlot = async (userId, dateKey, field, limit) => {
  try {
    await CommunityUsage.updateOne(
      { user: userId, dateKey },
      { $setOnInsert: { user: userId, dateKey, postCount: 0, commentCount: 0 } },
      { upsert: true }
    );
  } catch (err) {
    if (err.code !== 11000) throw err;
  }

  const updated = await CommunityUsage.findOneAndUpdate(
    { user: userId, dateKey, [field]: { $lt: limit } },
    { $inc: { [field]: 1 } },
    { new: true }
  ).lean();

  return updated;
};

const refundCommunitySlot = async (userId, dateKey, field) => {
  await CommunityUsage.updateOne(
    { user: userId, dateKey, [field]: { $gt: 0 } },
    { $inc: { [field]: -1 } }
  );
};

const formatReactionCounts = (reactions = {}) => ({
  fire: reactions.fire?.length || 0,
  mindblown: reactions.mindblown?.length || 0,
  laugh: reactions.laugh?.length || 0
});

const getMyReaction = (reactions = {}, userId) => {
  if (!userId) return null;
  for (const key of VALID_REACTIONS) {
    if ((reactions[key] || []).some((uid) => uid.toString() === userId)) return key;
  }
  return null;
};

export const getApprovedPosts = async (req, res) => {
  try {
    const currentUserId = getOptionalUserId(req);
    const parsedPage = Number.parseInt(req.query.page, 10);
    const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const rawPosts = await CommunityPost.find({ status: 'approved', 'reports.2': { $exists: false } })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit + 1)
      .populate('user', 'name')
      .lean();

    const hasMore = rawPosts.length > limit;
    const posts = hasMore ? rawPosts.slice(0, limit) : rawPosts;

    const postIds = posts.map((post) => post._id);
    const [usage, commentCounts] = await Promise.all([
      currentUserId
        ? CommunityUsage.findOne({ user: currentUserId, dateKey: getDateKey() })
            .select('postCount')
            .lean()
        : null,
      postIds.length
        ? Comment.aggregate([
            { $match: { post: { $in: postIds }, 'reports.2': { $exists: false } } },
            { $group: { _id: '$post', count: { $sum: 1 } } }
          ])
        : []
    ]);
    const remainingPosts = currentUserId
      ? Math.max(0, DAILY_POST_LIMIT - (usage?.postCount || 0))
      : null;
    const commentCountByPost = new Map(
      commentCounts.map(({ _id, count }) => [_id.toString(), count])
    );

    const formatted = posts.map((post) => ({
      _id: post._id,
      text: post.text,
      authorId: post.user?._id?.toString() || null,
      authorFirstName: post.user?.name?.trim().split(/\s+/)[0] || 'Anonymous',
      isOwner: Boolean(currentUserId && post.user?._id?.toString() === currentUserId),
      likeCount: new Set([...(post.likes || []), ...(post.reactions?.fire || []), ...(post.reactions?.mindblown || []), ...(post.reactions?.laugh || [])].map(String)).size,
      liked: Boolean(currentUserId && new Set([...(post.likes || []), ...(post.reactions?.fire || []), ...(post.reactions?.mindblown || []), ...(post.reactions?.laugh || [])].map(String)).has(currentUserId)),
      reported: Boolean(currentUserId && new Set((post.reports || []).map(String)).has(currentUserId)),
      commentCount: commentCountByPost.get(post._id.toString()) || 0,
      createdAt: post.createdAt
    }));

    return res.json({ posts: formatted, remainingPosts, hasMore });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const createPost = async (req, res) => {
  try {
    const { text } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text is required.' });
    }

    const trimmed = text.trim().replace(/^what\s+if\s+(?=what\s+if\b)/i, '');
    if (!/^what if\b/i.test(trimmed)) {
      return res.status(400).json({ error: 'Text must start with "What if".' });
    }
    const afterPrefix = trimmed.replace(/^what\s*if\b/i, '').trim();
    if (!/\S/u.test(afterPrefix)) {
      return res.status(400).json({ error: 'Please write at least one character after "What if".' });
    }
    if (trimmed.length > MAX_POST_LENGTH) {
      return res.status(400).json({ error: `Text must be ${MAX_POST_LENGTH} characters or less.` });
    }
    if (LINK_PATTERN.test(trimmed)) {
      return res.status(400).json({ error: 'Links are not allowed.' });
    }
    if (hasBadWords(trimmed)) {
      return res.status(400).json({ error: 'Please keep posts respectful.' });
    }

    const dateKey = getDateKey();
    const reserved = await reserveCommunitySlot(req.user.id, dateKey, 'postCount', DAILY_POST_LIMIT);
    if (!reserved) {
      return res.status(429).json({
        error: "You've reached today's post limit.",
        remainingPosts: 0
      });
    }

    let post;
    let author;
    try {
      [post, author] = await Promise.all([
        CommunityPost.create({
          text: trimmed,
          user: req.user.id,
          status: 'approved'
        }),
        User.findById(req.user.id).select('name').lean()
      ]);
    } catch (err) {
      await refundCommunitySlot(req.user.id, dateKey, 'postCount');
      throw err;
    }

    return res.status(201).json({
      _id: post._id,
      text: post.text,
      status: post.status,
      authorId: req.user.id,
      authorFirstName: author?.name?.trim().split(/\s+/)[0] || 'Anonymous',
      isOwner: true,
      likeCount: 0,
      liked: false,
      commentCount: 0,
      createdAt: post.createdAt,
      remainingPosts: Math.max(0, DAILY_POST_LIMIT - (reserved.postCount || 0))
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const reactToPost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findOne({ _id: id, status: 'approved', 'reports.2': { $exists: false } })
      .select('likes reactions')
      .lean();
    if (!post) {
      return res.status(404).json({ error: 'Approved post not found.' });
    }

    const userId = req.user.id;
    const likedUsers = new Set([...(post.likes || []), ...(post.reactions?.fire || []), ...(post.reactions?.mindblown || []), ...(post.reactions?.laugh || [])].map(String));
    const alreadyLiked = likedUsers.has(userId);

    let updated;
    if (alreadyLiked) {
      updated = await CommunityPost.findOneAndUpdate(
        { _id: id, status: 'approved' },
        { $pull: { likes: userId } },
        { new: true }
      ).lean();
    } else {
      updated = await CommunityPost.findOneAndUpdate(
        { _id: id, status: 'approved' },
        { $addToSet: { likes: userId } },
        { new: true }
      ).lean();
    }

    if (!updated) {
      return res.status(404).json({ error: 'Approved post not found.' });
    }

    const likeCount = new Set([...(updated.likes || []), ...(updated.reactions?.fire || []), ...(updated.reactions?.mindblown || []), ...(updated.reactions?.laugh || [])].map(String)).size;
    const liked = new Set([...(updated.likes || []), ...(updated.reactions?.fire || []), ...(updated.reactions?.mindblown || []), ...(updated.reactions?.laugh || [])].map(String)).has(userId);

    return res.json({
      _id: updated._id,
      liked,
      likeCount
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findById(id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (post.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await Comment.deleteMany({ post: post._id });
    await post.deleteOne();
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getComments = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const approvedPost = await CommunityPost.exists({ _id: id, status: 'approved', 'reports.2': { $exists: false } });
    if (!approvedPost) {
      return res.status(404).json({ error: 'Approved post not found.' });
    }

    const currentUserId = getOptionalUserId(req);
    const comments = await Comment.find({ post: id, 'reports.2': { $exists: false } })
      .sort({ createdAt: 1, _id: 1 })
      .limit(50)
      .populate('user', 'name')
      .lean();

    const formatted = comments.map((comment) => ({
      _id: comment._id,
      text: comment.text,
      authorId: comment.user?._id?.toString() || null,
      authorFirstName: comment.user?.name?.trim().split(/\s+/)[0] || 'Anonymous',
      isOwner: Boolean(currentUserId && comment.user?._id?.toString() === currentUserId),
      reported: Boolean(currentUserId && new Set((comment.reports || []).map(String)).has(currentUserId)),
      createdAt: comment.createdAt
    }));

    return res.json(formatted);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const createComment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const approvedPost = await CommunityPost.exists({ _id: id, status: 'approved', 'reports.2': { $exists: false } });
    if (!approvedPost) {
      return res.status(404).json({ error: 'Approved post not found.' });
    }

    const { text } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Comment text is required.' });
    }

    const trimmed = text.trim();
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      return res.status(400).json({ error: `Comment must be ${MAX_COMMENT_LENGTH} characters or less.` });
    }
    if (LINK_PATTERN.test(trimmed)) {
      return res.status(400).json({ error: 'Links are not allowed.' });
    }
    if (hasBadWords(trimmed)) {
      return res.status(400).json({ error: 'Please keep posts respectful.' });
    }

    const dateKey = getDateKey();
    const reserved = await reserveCommunitySlot(req.user.id, dateKey, 'commentCount', DAILY_COMMENT_LIMIT);
    if (!reserved) {
      return res.status(429).json({ error: `Daily comment limit reached (max ${DAILY_COMMENT_LIMIT} per day).` });
    }

    let comment;
    let author;
    try {
      [comment, author] = await Promise.all([
        Comment.create({ post: id, user: req.user.id, text: trimmed }),
        User.findById(req.user.id).select('name').lean()
      ]);
    } catch (err) {
      await refundCommunitySlot(req.user.id, dateKey, 'commentCount');
      throw err;
    }

    return res.status(201).json({
      _id: comment._id,
      text: comment.text,
      authorId: req.user.id,
      authorFirstName: author?.name?.trim().split(/\s+/)[0] || 'Anonymous',
      isOwner: true,
      createdAt: comment.createdAt
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const reportComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ error: 'Invalid comment ID.' });
    }

    const comment = await Comment.findById(commentId).select('user reports').lean();
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    if (comment.user.toString() === req.user.id) {
      return res.status(400).json({ error: 'You cannot report your own comment.' });
    }
    if ((comment.reports || []).some((uid) => uid.toString() === req.user.id)) {
      return res.status(409).json({ error: 'You have already reported this comment.' });
    }

    const updated = await Comment.findByIdAndUpdate(
      commentId,
      { $addToSet: { reports: req.user.id } },
      { new: true }
    ).lean();

    return res.json({
      reported: true,
      reportCount: updated.reports?.length || 0
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ error: 'Invalid comment ID.' });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    const isAuthor = comment.user.toString() === req.user.id;
    let isPostOwner = false;
    if (!isAuthor) {
      const post = await CommunityPost.findById(comment.post).select('user');
      isPostOwner = !!post && post.user.toString() === req.user.id;
    }
    if (!isAuthor && !isPostOwner) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await comment.deleteOne();
    return res.json({ deleted: true, id: commentId });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const reportPost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findOne({ _id: id, status: 'approved', 'reports.2': { $exists: false } })
      .select('user reports')
      .lean();
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (post.user.toString() === req.user.id) {
      return res.status(400).json({ error: 'You cannot report your own post.' });
    }
    if ((post.reports || []).some((uid) => uid.toString() === req.user.id)) {
      return res.status(409).json({ error: 'You have already reported this post.' });
    }

    const updated = await CommunityPost.findByIdAndUpdate(
      id,
      { $addToSet: { reports: req.user.id } },
      { new: true }
    ).lean();

    return res.json({
      reported: true,
      reportCount: updated.reports?.length || 0
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
