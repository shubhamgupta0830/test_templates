/**
 * Browser-Use execution engine.
 *
 * Submits all resolved scripts in parallel via Promise.allSettled.
 * Returns { status, taskIds, sessions, requests, scriptErrors }.
 * A background poller in index.js updates the TestRun status when tasks complete.
 *
 * API docs: https://api.browser-use.com/api/v2
 * Auth: X-Browser-Use-API-Key header
 */

const BROWSER_USE_API = 'https://api.browser-use.com/api/v2';

async function submitBrowserUseTask(taskText, apiKey) {
  const response = await fetch(`${BROWSER_USE_API}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Browser-Use-API-Key': apiKey,
    },
    body: JSON.stringify({ task: taskText }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || err.message || `Browser-Use API error: ${response.status}`);
  }

  return response.json(); // { id, sessionId, status, ... }
}

export async function triggerExecution(testRun) {
  const apiKey = process.env.BROWSER_USE_API_KEY;

  if (!apiKey) {
    console.warn('[BrowserUse] BROWSER_USE_API_KEY not set — skipping real execution');
    return {
      status: 'submitted',
      detail: 'No API key configured. Set BROWSER_USE_API_KEY in .env to enable execution.',
    };
  }

  const taskIds = {};
  const sessions = {};
  const requests = {};
  const scriptErrors = {};

  const maskedKey = `${apiKey.slice(0, 6)}${'*'.repeat(Math.max(0, apiKey.length - 10))}${apiKey.slice(-4)}`;
  const entries = [...testRun.resolvedSnapshot];

  const results = await Promise.allSettled(
    entries.map(([scriptId, resolvedText]) => {
      requests[scriptId] = {
        url: `${BROWSER_USE_API}/tasks`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-Use-API-Key': maskedKey,
        },
        body: { task: resolvedText },
      };
      return submitBrowserUseTask(resolvedText, apiKey)
        .then((task) => ({ scriptId, task }))
        .catch((err) => Promise.reject({ scriptId, message: err.message }));
    })
  );

  let anySubmitted = false;
  for (const result of results) {
    if (result.status === 'fulfilled') {
      const { scriptId, task } = result.value;
      taskIds[scriptId] = task.id;
      sessions[scriptId] = task.sessionId ?? null;
      anySubmitted = true;
      console.log(`[BrowserUse] Script ${scriptId} → task ${task.id}`);
    } else {
      const { scriptId, message } = result.reason;
      scriptErrors[scriptId] = message;
      console.error(`[BrowserUse] Failed to submit script ${scriptId}:`, message);
    }
  }

  const status = anySubmitted ? 'running' : 'failed';
  const detail = !anySubmitted
    ? `All ${entries.length} script${entries.length !== 1 ? 's' : ''} failed to submit.`
    : undefined;

  return {
    status,
    taskIds,
    sessions,
    requests,
    scriptErrors,
    ...(detail ? { detail } : {}),
  };
}

export async function getBrowserUseTaskStatus(taskId) {
  const apiKey = process.env.BROWSER_USE_API_KEY;

  const response = await fetch(`${BROWSER_USE_API}/tasks/${taskId}`, {
    headers: { 'X-Browser-Use-API-Key': apiKey },
  });

  if (!response.ok) {
    throw new Error(`Failed to get task status for ${taskId}: ${response.status}`);
  }

  return response.json();
  // Response shape: { id, status: 'running'|'finished'|'stopped'|'failed', steps: [...], output: '...', ... }
}

export async function getLiveUrl(sessionId) {
  const apiKey = process.env.BROWSER_USE_API_KEY;

  const response = await fetch(`${BROWSER_USE_API}/sessions/${sessionId}`, {
    headers: { 'X-Browser-Use-API-Key': apiKey },
  });

  if (!response.ok) {
    throw new Error(`Failed to get session ${sessionId}: ${response.status}`);
  }

  return response.json(); // { liveUrl, ... }
}
