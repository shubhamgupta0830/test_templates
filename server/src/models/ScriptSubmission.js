import mongoose from 'mongoose';

const variableSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    defaultValue: { type: String, default: '' },
    description: { type: String, default: '' },
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

const scriptSubmissionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    scriptText: { type: String, default: '' },
    variables: [variableSchema],
    tags: [{ type: String }],
    // The module this script belongs to (required so it can be promoted to TestScript)
    moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true },
    // Optional: customer context for which this script is being submitted
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewNotes: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    // Tester-reported execution stats
    timesRun: { type: Number, default: null },
    successRate: { type: Number, default: null, min: 0, max: 100 },
  },
  { timestamps: true }
);

export default mongoose.model('ScriptSubmission', scriptSubmissionSchema);
