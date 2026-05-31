const User = require('../models/User');
const Scan = require('../models/Scan');

exports.listUsers = async (_req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ users });
};

exports.deleteUser = async (req, res) => {
  const u = await User.findByIdAndUpdate(req.params.id, { banned: true }, { new: true });
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json({ ok: true, user: u });
};

exports.stats = async (_req, res) => {
  const [users, totalScans, threats, critical, dangerous, medium, safe] = await Promise.all([
    User.countDocuments(),
    Scan.countDocuments(),
    Scan.countDocuments({ threatLevel: { $ne: 'Safe' } }),
    Scan.countDocuments({ threatLevel: 'Critical Threat' }),
    Scan.countDocuments({ threatLevel: 'Dangerous' }),
    Scan.countDocuments({ threatLevel: 'Medium Risk' }),
    Scan.countDocuments({ threatLevel: 'Safe' })
  ]);
  const recent = await Scan.find().sort({ scanDate: -1 }).limit(20).populate('userId', 'username email');
  res.json({ users, totalScans, threats, byLevel: { critical, dangerous, medium, safe }, recent });
};

exports.allScans = async (_req, res) => {
  const scans = await Scan.find().sort({ scanDate: -1 }).limit(200).populate('userId', 'username email');
  res.json({ scans });
};

exports.deleteScan = async (req, res) => {
  const s = await Scan.findByIdAndDelete(req.params.id);
  if (!s) return res.status(404).json({ error: 'Scan not found' });
  res.json({ ok: true });
};
