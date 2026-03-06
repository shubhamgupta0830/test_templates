import { Router } from 'express';
import TestScript from '../models/TestScript.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// GET /api/test-scripts?moduleId=&status=&search=&tags=
router.get('/', requireAuth, async (req, res) => {
  try {
    const { moduleId, status, search, tags } = req.query;
    const filter = {};
    if (moduleId) filter.moduleId = moduleId;
    if (status) filter.status = status;
    if (search) filter.title = { $regex: search, $options: 'i' };
    if (tags) filter.tags = { $in: tags.split(',') };

    const scripts = await TestScript.find(filter).populate('moduleId', 'name icon').sort({ title: 1 });
    res.json(scripts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/test-scripts/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const script = await TestScript.findById(req.params.id).populate('moduleId', 'name icon');
    if (!script) return res.status(404).json({ message: 'Test script not found' });
    res.json(script);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/test-scripts  — admin only
router.post('/', requireAdmin, async (req, res) => {
  try {
    const script = await TestScript.create(req.body);
    res.status(201).json(script);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/test-scripts/:id  — admin only
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const script = await TestScript.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!script) return res.status(404).json({ message: 'Test script not found' });
    res.json(script);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/test-scripts/:id  — admin only
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const script = await TestScript.findByIdAndDelete(req.params.id);
    if (!script) return res.status(404).json({ message: 'Test script not found' });
    res.json({ message: 'Test script deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
