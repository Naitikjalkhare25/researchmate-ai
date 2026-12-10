import mongoose from 'mongoose';

const researchPaperSchema = new mongoose.Schema({
  paperId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true },
  abstract: { type: String, default: '' },
  authors: [{ type: String }],
  publicationYear: { type: Number, index: true },
  category: {
    type: String,
    enum: [
      'Artificial Intelligence', 'Machine Learning', 'Deep Learning',
      'Cybersecurity', 'Data Science', 'Cloud Computing',
      'MLOps', 'Software Engineering', 'Other'
    ],
    default: 'Other',
  },
  doi: { type: String, default: null },
  pdfUrl: { type: String, default: null },
  externalUrl: { type: String, default: null },
  citationCount: { type: Number, default: 0 },
  source: {
    type: String,
    enum: ['openalex', 'semantic_scholar', 'arxiv', 'upload'],
    required: true,
  },
  sourceId: { type: String },
  keywords: [{ type: String }],
  cachedAt: { type: Date, default: Date.now },
}, { timestamps: true });

researchPaperSchema.index({ title: 'text', abstract: 'text' });
researchPaperSchema.index({ source: 1, sourceId: 1 });

export default mongoose.model('ResearchPaper', researchPaperSchema);
