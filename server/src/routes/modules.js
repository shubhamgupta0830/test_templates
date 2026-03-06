import { Router } from 'express';
import Module from '../models/Module.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// GET /api/modules  — all active modules with script counts
router.get('/', requireAuth, async (req, res) => {
  try {
    const { search, category } = req.query;
    const filter = {};
    if (search) filter.name = { $regex: search, $options: 'i' };
    if (category) filter.category = category;

    const modules = await Module.find(filter).sort({ name: 1 });
    res.json(modules);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/modules/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const mod = await Module.findById(req.params.id);
    if (!mod) return res.status(404).json({ message: 'Module not found' });
    res.json(mod);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/modules  — admin only
router.post('/', requireAdmin, async (req, res) => {
  try {
    const mod = await Module.create(req.body);
    res.status(201).json(mod);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/modules/:id  — admin only
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const mod = await Module.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!mod) return res.status(404).json({ message: 'Module not found' });
    res.json(mod);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/modules/:id  — admin only
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const mod = await Module.findByIdAndDelete(req.params.id);
    if (!mod) return res.status(404).json({ message: 'Module not found' });
    res.json({ message: 'Module deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
