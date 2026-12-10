import mongoose from 'mongoose';

const savedPaperSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  paperId: { type: String, required: true },
  paperData: {
    title: String,
    abstract: String,
    authors: [String],
    publicationYear: Number,
    category: String,
    doi: String,
    externalUrl: String,
    citationCount: Number,
    source: String,
    keywords: [String],
  },
  tags: [{ type: String }],
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

savedPaperSchema.index({ userId: 1, paperId: 1 }, { unique: true });
savedPaperSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('SavedPaper', savedPaperSchema);
