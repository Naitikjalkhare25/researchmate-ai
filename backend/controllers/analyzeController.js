import path from 'path';
import fs from 'fs';
import { analyzePDF } from '../services/aiService.js';
import AnalysisReport from '../models/AnalysisReport.js';

export const analyzeUpload = async (req, res) => {
  let filePath = null;
  try {
    if (!req.file) return res.status(400).json({ error: 'No PDF file uploaded.' });

    filePath = req.file.path;
    const fileName = req.file.originalname;

    // Call Python AI service
    const analysis = await analyzePDF(filePath, fileName);

    // Save report to DB
    const report = await AnalysisReport.create({
      userId: req.user._id,
      paperTitle: analysis.title || fileName,
      fileName,
      analysis: analysis.sections,
      wordCount: analysis.word_count || 0,
      pageCount: analysis.page_count || 0,
    });

    res.json({
      reportId: report._id,
      title: analysis.title || fileName,
      fileName,
      pageCount: analysis.page_count,
      wordCount: analysis.word_count,
      sections: analysis.sections,
      createdAt: report.createdAt,
    });
  } catch (err) {
    console.error('[Analyze]', err.message);
    if (err.code === 'ECONNREFUSED' || err.code === 'ERR_NETWORK') {
      return res.status(503).json({ error: 'AI service is not running. Start it with: uvicorn app.main:app --port 8000' });
    }
    res.status(500).json({ error: err.response?.data?.detail || err.message || 'Analysis failed.' });
  } finally {
    // Clean up uploaded file after analysis
    if (filePath && fs.existsSync(filePath)) {
      fs.unlink(filePath, () => {});
    }
  }
};
