import mongoose from 'mongoose';

const testRunSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    scriptIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TestScript' }],
    // Resolved plain-text script bodies at time of run, keyed by scriptId string
    resolvedSnapshot: { type: Map, of: String, default: {} },
    // Variable values used, keyed by scriptId string
    variableValuesSnapshot: { type: Map, of: Object, default: {} },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['submitted', 'running', 'completed', 'failed'], default: 'submitted' },
    // Response from the (future) execution engine
    executionResponse: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('TestRun', testRunSchema);
