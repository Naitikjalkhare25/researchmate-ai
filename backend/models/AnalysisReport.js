import mongoose from 'mongoose';

const analysisReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  paperId: { type: String },
  paperTitle: { type: String },
  fileName: { type: String },
  analysis: {
    abstract_summary: String,
    research_problem: String,
    research_objectives: String,
    methodology: String,
    algorithms_used: String,
    dataset_used: String,
    experimental_results: String,
    advantages: String,
    limitations: String,
    future_scope: String,
    keywords: [String],
  },
  wordCount: { type: Number, default: 0 },
  pageCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

analysisReportSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('AnalysisReport', analysisReportSchema);
