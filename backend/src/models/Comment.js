import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityPost', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, maxlength: 200 },
  reports: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
  createdAt: { type: Date, default: Date.now }
});

commentSchema.index({ post: 1, createdAt: 1, _id: 1 });
commentSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Comment', commentSchema);
