/**
 * One-time admin setup script.
 * Run: node server/scripts/setupAdmin.js
 *
 * Set MONGO_URI and the PIN in your .env before running.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { readFileSync } from 'fs';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') });

const ADMIN_NAME  = process.env.ADMIN_NAME  || 'Admin';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.com';
const ADMIN_PIN   = process.env.ADMIN_PIN;

if (!ADMIN_PIN) {
  console.error('Set ADMIN_PIN in server/.env before running this script.');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);

// Dynamic import after connection
const { default: User } = await import('../src/models/User.js');

const existing = await User.findOne({ role: 'admin' });
if (existing) {
  console.log('Admin already exists:', existing.email);
  process.exit(0);
}

const pinHash = await bcrypt.hash(String(ADMIN_PIN), 12);
await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, role: 'admin', pinHash, isActive: true });
console.log(`Admin created: ${ADMIN_EMAIL}`);
await mongoose.disconnect();
