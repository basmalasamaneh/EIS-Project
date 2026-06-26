const { uploadFile } = require('../services/storageService');

exports.uploadMedia = async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'file is required' });
  try {
    const result = await uploadFile(req.file);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
