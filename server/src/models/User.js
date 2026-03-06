import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ['admin', 'stakeholder', 'tester'], default: 'stakeholder' },
    isActive: { type: Boolean, default: true },
    // Only set for the admin account
    pinHash: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
