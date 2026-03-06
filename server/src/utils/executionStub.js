/**
 * Stub execution engine.
 *
 * This function is the integration point for a real browser-automation system
 * (e.g. Playwright, Selenium, or a proprietary browser API).
 *
 * Contract:
 *   Input:  testRun document (populated with resolvedSnapshot and variableValuesSnapshot)
 *   Output: Promise<{ status: 'submitted' | 'running' | 'completed' | 'failed', detail: any }>
 *
 * Replace the body of this function to integrate with the real execution backend.
 */
export async function triggerExecution(testRun) {
  console.log('[ExecutionStub] Received test run:', testRun._id.toString());
  console.log('[ExecutionStub] Scripts:', testRun.scriptIds.map((id) => id.toString()));
  console.log('[ExecutionStub] Resolved script texts:');
  for (const [scriptId, text] of testRun.resolvedSnapshot) {
    console.log(`  [${scriptId}]:\n${text}\n`);
  }

  // TODO: Replace with real execution call, e.g.:
  // const response = await browserApi.submitRun({ runId: testRun._id, steps: testRun.resolvedSnapshot });
  // return { status: 'submitted', detail: response };

  return {
    status: 'submitted',
    detail: { message: 'Execution stub — no automation engine connected yet.' },
  };
}
