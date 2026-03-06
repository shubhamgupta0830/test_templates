import { Router } from 'express';
import CustomerScriptConfig from '../models/CustomerScriptConfig.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/customer-configs?customerId=&scriptId=
// Returns one or many configs depending on provided filters
router.get('/', requireAuth, async (req, res) => {
  try {
    const { customerId, scriptId } = req.query;
    const filter = {};
    if (customerId) filter.customerId = customerId;
    if (scriptId) filter.scriptId = scriptId;
    const configs = await CustomerScriptConfig.find(filter);
    res.json(configs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/customer-configs/:customerId/:scriptId
router.get('/:customerId/:scriptId', requireAuth, async (req, res) => {
  try {
    const config = await CustomerScriptConfig.findOne({
      customerId: req.params.customerId,
      scriptId: req.params.scriptId,
    });
    if (!config) {
      // Return empty config rather than 404 — caller can treat this as "no values saved yet"
      return res.json({ customerId: req.params.customerId, scriptId: req.params.scriptId, variableValues: {} });
    }
    res.json(config);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/customer-configs/:customerId/:scriptId
// Body: { variableValues: { key: value, ... } }
// Upserts the config for a customer+script pair
router.put('/:customerId/:scriptId', requireAuth, async (req, res) => {
  try {
    const { variableValues } = req.body;
    const config = await CustomerScriptConfig.findOneAndUpdate(
      { customerId: req.params.customerId, scriptId: req.params.scriptId },
      { variableValues },
      { upsert: true, new: true, runValidators: true }
    );
    res.json(config);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
