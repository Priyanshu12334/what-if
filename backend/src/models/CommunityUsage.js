import mongoose from 'mongoose';

const communityUsageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dateKey: { type: String, required: true },
  postCount: { type: Number, default: 0 },
  commentCount: { type: Number, default: 0 }
});

communityUsageSchema.index({ user: 1, dateKey: 1 }, { unique: true });

export default mongoose.model('CommunityUsage', communityUsageSchema);
