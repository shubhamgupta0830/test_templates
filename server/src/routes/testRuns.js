import { Router } from 'express';
import TestRun from '../models/TestRun.js';
import TestScript from '../models/TestScript.js';
import CustomerScriptConfig from '../models/CustomerScriptConfig.js';
import { requireAuth } from '../middleware/auth.js';
import { resolveText } from '../utils/interpolate.js';
import { triggerExecution } from '../utils/executionStub.js';

const router = Router();

// POST /api/test-runs/execute
// Body: {
//   customerId: string,
//   scriptIds: string[],
//   variableOverrides?: { [scriptId]: { [key]: value } }  // optional per-run overrides
// }
router.post('/execute', requireAuth, async (req, res) => {
  try {
    const { customerId, scriptIds, variableOverrides = {} } = req.body;

    if (!customerId || !scriptIds?.length) {
      return res.status(400).json({ message: 'customerId and scriptIds are required' });
    }

    const scripts = await TestScript.find({ _id: { $in: scriptIds } });
    if (!scripts.length) return res.status(404).json({ message: 'No matching scripts found' });

    const resolvedSnapshot = {};
    const variableValuesSnapshot = {};

    for (const script of scripts) {
      const scriptIdStr = script._id.toString();

      // Fetch saved customer config values
      const savedConfig = await CustomerScriptConfig.findOne({
        customerId,
        scriptId: script._id,
      });

      const savedValues = savedConfig?.variableValues
        ? Object.fromEntries(savedConfig.variableValues)
        : {};

      // Merge: defaults < saved customer values < per-run overrides
      const defaults = Object.fromEntries(
        script.variables.map((v) => [v.key, v.defaultValue])
      );
      const finalValues = {
        ...defaults,
        ...savedValues,
        ...(variableOverrides[scriptIdStr] ?? {}),
      };

      resolvedSnapshot[scriptIdStr] = resolveText(script.scriptText, finalValues);
      variableValuesSnapshot[scriptIdStr] = finalValues;
    }

    const testRun = await TestRun.create({
      customerId,
      scriptIds,
      resolvedSnapshot,
      variableValuesSnapshot,
      triggeredBy: req.user.userId,
      status: 'submitted',
    });

    // Call the execution engine (currently a stub)
    const execResult = await triggerExecution(testRun);
    testRun.executionResponse = execResult;
    testRun.status = execResult.status;
    await testRun.save();

    res.status(201).json({
      runId: testRun._id,
      status: testRun.status,
      executionResponse: testRun.executionResponse,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/test-runs?customerId=&limit=50
router.get('/', requireAuth, async (req, res) => {
  try {
    const { customerId, limit = 50 } = req.query;
    const filter = {};
    if (customerId) filter.customerId = customerId;

    const runs = await TestRun.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .populate('customerId', 'name')
      .populate('scriptIds', 'title')
      .populate('triggeredBy', 'name email');

    res.json(runs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/test-runs/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const run = await TestRun.findById(req.params.id)
      .populate('customerId', 'name')
      .populate('scriptIds', 'title moduleId')
      .populate('triggeredBy', 'name email');
    if (!run) return res.status(404).json({ message: 'Test run not found' });
    res.json(run);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
