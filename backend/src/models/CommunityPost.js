import mongoose from 'mongoose';

const communityPostSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true, maxlength: 150 },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'approved'], default: 'approved' },
  likes: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
  reports: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
  createdAt: { type: Date, default: Date.now }
});

communityPostSchema.index({ status: 1, createdAt: -1, _id: -1 });
communityPostSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('CommunityPost', communityPostSchema);
