import AnalysisReport from '../models/AnalysisReport.js';

export const getReports = async (req, res) => {
  try {
    const reports = await AnalysisReport.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('-analysis')
      .lean();
    res.json({ reports, total: reports.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getReport = async (req, res) => {
  try {
    const report = await AnalysisReport.findOne({ _id: req.params.id, userId: req.user._id });
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    res.json({ report });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteReport = async (req, res) => {
  try {
    const result = await AnalysisReport.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!result) return res.status(404).json({ error: 'Report not found.' });
    res.json({ message: 'Report deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
