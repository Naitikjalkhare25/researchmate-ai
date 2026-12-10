import mongoose from 'mongoose';

const searchHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  query: { type: String, required: true, trim: true },
  filters: {
    category: String,
    yearFrom: Number,
    yearTo: Number,
    author: String,
    sortBy: { type: String, default: 'relevance' },
  },
  resultCount: { type: Number, default: 0 },
  sources: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

searchHistorySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('SearchHistory', searchHistorySchema);
