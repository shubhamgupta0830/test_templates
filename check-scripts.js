require('dotenv').config({ path: './server/.env' });
const mongoose = require('mongoose');

async function check() {
  const mongoUri = process.env.MONGO_URI;
  console.log('Connecting to:', mongoUri ? mongoUri.substring(0, 50) + '...' : 'NO URI FOUND');
  
  await mongoose.connect(mongoUri);
  const TestScript = require('./server/src/models/TestScript.js').default;

  const scripts = await TestScript.find().limit(3);
  console.log(`\nFound ${scripts.length} scripts\n`);

  scripts.forEach((s, i) => {
    console.log(`--- Script ${i + 1} ---`);
    console.log(`Title: ${s.title}`);
    console.log(`Has scriptText: ${!!s.scriptText}`);
    if (s.scriptText) {
      console.log(`ScriptText length: ${s.scriptText.length}`);
      console.log(`Preview: ${s.scriptText.substring(0, 80).replace(/\n/g, ' ')}`);
    }
    console.log(`Variables: ${s.variables?.length || 0}`);
    console.log('');
  });

  await mongoose.disconnect();
}

check().catch(err => {
  console.error(err);
  process.exit(1);
});
