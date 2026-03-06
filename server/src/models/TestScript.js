import mongoose from 'mongoose';

const variableSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },       // e.g. "customerName" — matches {{customerName}} in scriptText
    label: { type: String, required: true },      // Human-readable label shown to stakeholders
    defaultValue: { type: String, default: '' },
    description: { type: String, default: '' },  // Hint shown to the person filling in the value
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

const testScriptSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true },
    status: { type: String, enum: ['draft', 'approved', 'deprecated'], default: 'draft' },
    version: { type: String, default: '1.0.0' },
    tags: [{ type: String }],
    // Plain-text script body. Variables are embedded as {{variableName}} tokens.
    scriptText: { type: String, default: '' },
    // Variable declarations — define labels, defaults, and hints for each {{token}} used in scriptText.
    variables: [variableSchema],
  },
  { timestamps: true }
);

export default mongoose.model('TestScript', testScriptSchema);
