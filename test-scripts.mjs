import { config } from 'dotenv';
import { resolve } from 'path';
import mongoose from 'mongoose';

config({ path: resolve('./server/.env') });

import TestScript from './server/src/models/TestScript.js';

await mongoose.connect(process.env.MONGO_URI);
const scripts = await TestScript.find().limit(3);

console.log(`Found ${scripts.length} scripts`);
scripts.forEach((s, i) => {
  console.log(`\n--- Script ${i + 1} ---`);
  console.log(`Title: ${s.title}`);
  console.log(`Has scriptText: ${!!s.scriptText}`);
  if (s.scriptText) {
    console.log(`ScriptText length: ${s.scriptText.length}`);
    console.log(`First 100 chars: ${s.scriptText.substring(0, 100)}`);
  }
  console.log(`Has steps field: ${!!s.steps}`);
  console.log(`Variables count: ${s.variables?.length || 0}`);
});

await mongoose.disconnect();
