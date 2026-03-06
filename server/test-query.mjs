import 'dotenv/config';
import mongoose from 'mongoose';
import TestScript from './src/models/TestScript.js';

await mongoose.connect(process.env.MONGO_URI);
const scripts = await TestScript.find().limit(2);
console.log(`Found ${scripts.length} scripts:`);
scripts.forEach(s => {
  console.log(`\n---`);
  console.log(`Title: ${s.title}`);
  console.log(`Has scriptText: ${!!s.scriptText}`);
  console.log(`ScriptText length: ${s.scriptText?.length || 0}`);
  console.log(`ScriptText preview: ${(s.scriptText || '').substring(0, 80)}`);
  console.log(`Has steps: ${!!s.steps}`);
});
await mongoose.disconnect();
