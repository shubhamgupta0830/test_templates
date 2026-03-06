import { Router } from 'express';
import User from '../models/User.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// GET /api/users  — admin only. Optional ?role=stakeholder|tester to filter.
router.get('/', requireAdmin, async (req, res) => {
  try {
    const filter = { role: { $in: ['stakeholder', 'tester'] } };
    if (req.query.role && ['stakeholder', 'tester'].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    const users = await User.find(filter, '-pinHash').sort({ name: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/me  — current logged-in user info
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId, '-pinHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users  — admin only: whitelist a new stakeholder or tester
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, email, role } = req.body;
    if (!name || !email) return res.status(400).json({ message: 'name and email are required' });
    const assignedRole = role === 'tester' ? 'tester' : 'stakeholder';
    const user = await User.create({ name, email, role: assignedRole, isActive: true });
    res.status(201).json(user);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Email already whitelisted' });
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/users/:id  — admin only: update name, email, isActive
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { name, email, isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, isActive },
      { new: true, runValidators: true }
    ).select('-pinHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/users/:id  — admin only
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User removed from whitelist' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
