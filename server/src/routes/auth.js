import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const router = Router();

// POST /api/auth/admin-login
// Body: { pin: "1234" }
router.post('/admin-login', async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin) return res.status(400).json({ message: 'PIN is required' });

    const admin = await User.findOne({ role: 'admin' });
    if (!admin) return res.status(404).json({ message: 'Admin account not configured' });

    const match = await bcrypt.compare(String(pin), admin.pinHash);
    if (!match) return res.status(401).json({ message: 'Incorrect PIN' });

    const token = jwt.sign(
      { userId: admin._id, role: 'admin', name: admin.name },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ token, user: { id: admin._id, name: admin.name, role: 'admin' } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/user-access
// Body: { email: "user@example.com" }
// Returns a JWT if the user is whitelisted and active — no password required.
router.post('/user-access', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const user = await User.findOne({ email: email.toLowerCase().trim(), role: { $in: ['stakeholder', 'tester'] } });
    if (!user) return res.status(404).json({ message: 'Email not found in whitelist' });
    if (!user.isActive) return res.status(403).json({ message: 'Access has been revoked for this email' });

    const token = jwt.sign(
      { userId: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/setup-admin  (one-time setup — disabled once admin exists)
// Body: { name, email, pin }
router.post('/setup-admin', async (req, res) => {
  try {
    const existing = await User.findOne({ role: 'admin' });
    if (existing) return res.status(409).json({ message: 'Admin already configured' });

    const { name, email, pin } = req.body;
    if (!name || !email || !pin) return res.status(400).json({ message: 'name, email, and pin are required' });

    const pinHash = await bcrypt.hash(String(pin), 12);
    const admin = await User.create({ name, email, role: 'admin', pinHash, isActive: true });

    res.status(201).json({ message: 'Admin created', id: admin._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
