import mongoose from 'mongoose';

// Stores per-customer variable values for a specific test script.
// One document per (customer, script) pair.
const customerScriptConfigSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    scriptId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestScript', required: true },
    // Map of variableKey -> value. e.g. { customerName: "Acme Corp", baseUrl: "https://acme.example.com" }
    variableValues: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
);

customerScriptConfigSchema.index({ customerId: 1, scriptId: 1 }, { unique: true });

export default mongoose.model('CustomerScriptConfig', customerScriptConfigSchema);
