// whisper.rn's android/build.gradle declares its own old Android Gradle Plugin (7.2.1) classpath.
// The app already provides a newer one, and the old one drags in many stale downloads, so drop that block.
// Runs on npm postinstall; safe to run repeatedly.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'node_modules', 'whisper.rn', 'android', 'build.gradle');
if (fs.existsSync(file)) {
  const src = fs.readFileSync(file, 'utf8');
  const out = src.replace(/^buildscript \{[\s\S]*?\n\}\n/m, '');
  if (out !== src) fs.writeFileSync(file, out);
}
