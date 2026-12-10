import SavedPaper from '../models/SavedPaper.js';

export const getSaved = async (req, res) => {
  try {
    const { search, tag } = req.query;
    const filter = { userId: req.user._id };
    if (tag) filter['tags'] = tag;

    let saved = await SavedPaper.find(filter).sort({ createdAt: -1 }).lean();

    if (search) {
      const q = search.toLowerCase();
      saved = saved.filter(
        (s) =>
          s.paperData?.title?.toLowerCase().includes(q) ||
          s.paperData?.abstract?.toLowerCase().includes(q) ||
          s.paperData?.authors?.some((a) => a.toLowerCase().includes(q))
      );
    }

    res.json({ papers: saved, total: saved.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const savePaper = async (req, res) => {
  try {
    const { paperId, paperData, tags = [], notes = '' } = req.body;
    if (!paperId) return res.status(400).json({ error: 'paperId is required.' });

    const existing = await SavedPaper.findOne({ userId: req.user._id, paperId });
    if (existing) return res.status(409).json({ error: 'Paper already saved.' });

    const saved = await SavedPaper.create({ userId: req.user._id, paperId, paperData, tags, notes });
    res.status(201).json({ message: 'Paper saved.', saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const removeSaved = async (req, res) => {
  try {
    const result = await SavedPaper.findOneAndDelete({ userId: req.user._id, paperId: req.params.paperId });
    if (!result) return res.status(404).json({ error: 'Saved paper not found.' });
    res.json({ message: 'Paper removed from saved.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const checkSaved = async (req, res) => {
  try {
    const saved = await SavedPaper.findOne({ userId: req.user._id, paperId: req.params.paperId });
    res.json({ saved: !!saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
