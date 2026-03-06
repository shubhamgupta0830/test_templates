import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import moduleRoutes from './routes/modules.js';
import scriptRoutes from './routes/testScripts.js';
import customerRoutes from './routes/customers.js';
import configRoutes from './routes/customerConfigs.js';
import userRoutes from './routes/users.js';
import testRunRoutes from './routes/testRuns.js';
import scriptSubmissionRoutes from './routes/scriptSubmissions.js';
import TestRun from './models/TestRun.js';
import { getBrowserUseTaskStatus } from './utils/executionStub.js';

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/modules', moduleRoutes);
app.use('/api/test-scripts', scriptRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/customer-configs', configRoutes);
app.use('/api/users', userRoutes);
app.use('/api/test-runs', testRunRoutes);
app.use('/api/script-submissions', scriptSubmissionRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

// Background poller: checks browser-use status for running TestRuns every 10s
function startRunPoller() {
  if (!process.env.BROWSER_USE_API_KEY) return;

  setInterval(async () => {
    try {
      const runningRuns = await TestRun.find({ status: 'running' });
      for (const run of runningRuns) {
        const taskIds = run.executionResponse?.taskIds;
        if (!taskIds || !Object.keys(taskIds).length) continue;

        // Fetch all task statuses in parallel so scripts don't block each other
        const entries = Object.entries(taskIds);
        const results = await Promise.allSettled(
          entries.map(([scriptId, taskId]) =>
            getBrowserUseTaskStatus(taskId).then((data) => ({ scriptId, data }))
          )
        );

        let allFinished = true;
        let anyFailed = false;
        // Carry forward existing taskResults so prior step data isn't lost
        const taskResults = { ...(run.executionResponse?.taskResults ?? {}) };

        for (const result of results) {
          if (result.status === 'fulfilled') {
            const { scriptId, data } = result.value;
            taskResults[scriptId] = data;
            if (data.status === 'finished') {
              // done
            } else if (data.status === 'failed' || data.status === 'stopped') {
              anyFailed = true;
            } else {
              allFinished = false; // still running
            }
          } else {
            allFinished = false; // polling error — retry next cycle
            console.error('[Poller] Error checking task:', result.reason?.message);
          }
        }

        // Always persist updated taskResults so the UI sees live step data
        const prevExec = run.executionResponse?.toObject?.() ?? run.executionResponse ?? {};
        run.executionResponse = { ...prevExec, taskResults };

        if (allFinished || anyFailed) {
          run.status = anyFailed ? 'failed' : 'completed';
          console.log(`[Poller] Run ${run._id} → ${run.status}`);
        }

        await run.save();
      }
    } catch (err) {
      console.error('[Poller] Unexpected error:', err.message);
    }
  }, 10_000);

  console.log('[Poller] Browser-Use run poller started (10s interval)');
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    startRunPoller();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
