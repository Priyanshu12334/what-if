import express from 'express';
import { getDailyQuestion, submitDailyVote, getYesterdayResult } from '../controllers/dailyController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, getDailyQuestion);
router.get('/yesterday', auth, getYesterdayResult);
router.post('/vote', auth, submitDailyVote);

export default router;
