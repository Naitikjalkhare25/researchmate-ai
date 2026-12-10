import SearchHistory from '../models/SearchHistory.js';
import AnalysisReport from '../models/AnalysisReport.js';
import SavedPaper from '../models/SavedPaper.js';
import ResearchPaper from '../models/ResearchPaper.js';

export const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const [
      totalSearches,
      totalAnalyses,
      totalSaved,
      recentSearches,
      recentReports,
      savedByCategory,
      totalPapersInDB,
    ] = await Promise.all([
      SearchHistory.countDocuments({ userId }),
      AnalysisReport.countDocuments({ userId }),
      SavedPaper.countDocuments({ userId }),
      SearchHistory.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
      AnalysisReport.find({ userId }).sort({ createdAt: -1 }).limit(5).select('-analysis').lean(),
      SavedPaper.aggregate([
        { $match: { userId } },
        { $group: { _id: '$paperData.category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ResearchPaper.countDocuments(),
    ]);

    res.json({
      stats: {
        totalSearches,
        totalAnalyses,
        totalSaved,
        totalPapersDiscovered: totalPapersInDB,
      },
      recentSearches,
      recentReports,
      categoryDistribution: savedByCategory.map((c) => ({ category: c._id || 'Other', count: c.count })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
