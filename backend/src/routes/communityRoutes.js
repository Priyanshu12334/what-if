import express from 'express';
import {
  getApprovedPosts,
  createPost,
  reactToPost,
  reportPost,
  deletePost,
  getComments,
  createComment,
  reportComment,
  deleteComment
} from '../controllers/communityController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/', getApprovedPosts);
router.post('/', auth, createPost);
router.post('/:id/react', auth, reactToPost);
router.post('/:id/report', auth, reportPost);
router.delete('/:id', auth, deletePost);
router.get('/:id/comments', getComments);
router.post('/:id/comments', auth, createComment);
router.post('/comments/:commentId/report', auth, reportComment);
router.delete('/comments/:commentId', auth, deleteComment);

export default router;
