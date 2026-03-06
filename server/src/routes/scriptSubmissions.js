import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import ScriptSubmission from '../models/ScriptSubmission.js';
import TestScript from '../models/TestScript.js';
import { requireAuth, requireAdmin, requireTester } from '../middleware/auth.js';

const router = Router();

// GET /api/script-submissions
// Testers see only their own; admins see all. Supports ?status=&customerId=&moduleId=
router.get('/', requireAuth, async (req, res) => {
  try {
    const { status, customerId, moduleId } = req.query;
    const filter = {};

    if (req.user.role === 'tester') {
      filter.submittedBy = req.user.userId;
    }
    if (status) filter.status = status;
    if (customerId) filter.customerId = customerId;
    if (moduleId) filter.moduleId = moduleId;

    const submissions = await ScriptSubmission.find(filter)
      .populate('moduleId', 'name icon')
      .populate('customerId', 'name')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/script-submissions/analyze — LLM-powered variable extraction
// Body: { scriptText: string }
// Returns: { variables: [{ key, label, defaultValue, description }] }
router.post('/analyze', requireTester, async (req, res) => {
  try {
    const { scriptText } = req.body;
    if (!scriptText || !scriptText.trim()) {
      return res.status(400).json({ message: 'scriptText is required' });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ message: 'ANTHROPIC_API_KEY not configured on server' });
    }

    const prompt = `You are a test script variable extractor. Extract only values that would need to change when running this script in a different environment or for a different customer.

Extract ONLY:
- Login URLs / base URLs / environment URLs
- Usernames / emails used for login
- Passwords or API keys
- Customer or tenant identifiers
- Record IDs, order numbers, lot numbers, or other data-specific identifiers
- Dates or amounts that are test-specific inputs

Do NOT extract:
- Navigation menu labels or button text that are part of the application UI (e.g. "Supply Chain Execution", "Manage Lots", "Sign In")
- Icon characters (e.g. ≡, →, ✓)
- Generic step descriptions or instructional text
- Page titles that are fixed parts of the application

For each value:
- key: concise camelCase identifier (e.g. "baseUrl", "username", "lotNumber")
- label: human-readable name (e.g. "Base URL", "Username", "Lot Number")
- defaultValue: the EXACT value as it appears in the script — do not modify it
- description: one short sentence describing what it represents

Return ONLY a valid JSON array. No markdown, no explanation, nothing outside the array.
Shape:
[
  {
    "key": "camelCaseKey",
    "label": "Human Readable Label",
    "defaultValue": "exact value from script",
    "description": "what this value represents"
  }
]

If no configurable values are found, return [].

Test script:
${scriptText}`;

    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const raw = message.content[0]?.text?.trim() ?? '[]';
    console.log('[analyze] raw LLM response:', raw.slice(0, 300));
    // Strip markdown code fences if the model wrapped its response
    const stripped = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    let variables;
    try {
      variables = JSON.parse(stripped);
      if (!Array.isArray(variables)) variables = [];
    } catch (e) {
      console.error('[analyze] JSON parse error:', e.message, '| stripped:', stripped.slice(0, 200));
      variables = [];
    }

    res.json({ variables });
  } catch (err) {
    console.error('[analyze] Error:', err.message);
    res.status(500).json({ message: 'Failed to analyze script: ' + err.message });
  }
});

// GET /api/script-submissions/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const submission = await ScriptSubmission.findById(req.params.id)
      .populate('moduleId', 'name icon')
      .populate('customerId', 'name')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name');

    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    // Testers can only view their own
    if (req.user.role === 'tester' && String(submission.submittedBy._id) !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(submission);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/script-submissions — tester only
router.post('/', requireTester, async (req, res) => {
  try {
    const { title, description, scriptText, variables, tags, moduleId, customerId, timesRun, successRate } = req.body;
    const submission = await ScriptSubmission.create({
      title,
      description,
      scriptText,
      variables,
      tags,
      moduleId,
      customerId: customerId || null,
      submittedBy: req.user.userId,
      timesRun: timesRun != null ? Number(timesRun) : null,
      successRate: successRate != null ? Number(successRate) : null,
    });
    const populated = await submission.populate([
      { path: 'moduleId', select: 'name icon' },
      { path: 'customerId', select: 'name' },
      { path: 'submittedBy', select: 'name email' },
    ]);
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/script-submissions/:id — tester can update their own pending submission
router.put('/:id', requireTester, async (req, res) => {
  try {
    const submission = await ScriptSubmission.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    if (String(submission.submittedBy) !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (submission.status !== 'pending') {
      return res.status(400).json({ message: 'Cannot edit a submission that has already been reviewed' });
    }

    const { title, description, scriptText, variables, tags, moduleId, customerId, timesRun, successRate } = req.body;
    Object.assign(submission, {
      title, description, scriptText, variables, tags, moduleId,
      customerId: customerId || null,
      timesRun: timesRun != null ? Number(timesRun) : null,
      successRate: successRate != null ? Number(successRate) : null,
    });
    await submission.save();

    await submission.populate([
      { path: 'moduleId', select: 'name icon' },
      { path: 'customerId', select: 'name' },
      { path: 'submittedBy', select: 'name email' },
    ]);
    res.json(submission);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/script-submissions/:id — tester deletes their own pending submission
router.delete('/:id', requireTester, async (req, res) => {
  try {
    const submission = await ScriptSubmission.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    if (String(submission.submittedBy) !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (submission.status !== 'pending') {
      return res.status(400).json({ message: 'Cannot delete a submission that has already been reviewed' });
    }
    await submission.deleteOne();
    res.json({ message: 'Submission deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/script-submissions/:id/review — admin approves or rejects
// Body: { action: 'approve'|'reject', reviewNotes?: string }
// On approve, automatically promotes the submission to a TestScript (status: 'approved')
router.post('/:id/review', requireAdmin, async (req, res) => {
  try {
    const { action, reviewNotes } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: "action must be 'approve' or 'reject'" });
    }

    const submission = await ScriptSubmission.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    if (submission.status !== 'pending') {
      return res.status(400).json({ message: 'Submission has already been reviewed' });
    }

    submission.status = action === 'approve' ? 'approved' : 'rejected';
    submission.reviewNotes = reviewNotes || '';
    submission.reviewedBy = req.user.userId;
    submission.reviewedAt = new Date();
    await submission.save();

    let createdScript = null;
    if (action === 'approve') {
      createdScript = await TestScript.create({
        title: submission.title,
        description: submission.description,
        scriptText: submission.scriptText,
        variables: submission.variables,
        tags: submission.tags,
        moduleId: submission.moduleId,
        status: 'approved',
      });
    }

    await submission.populate([
      { path: 'moduleId', select: 'name icon' },
      { path: 'customerId', select: 'name' },
      { path: 'submittedBy', select: 'name email' },
      { path: 'reviewedBy', select: 'name' },
    ]);

    res.json({ submission, createdScript });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
