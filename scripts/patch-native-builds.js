// Some native libraries declare their own (older) Android Gradle Plugin classpath in android/build.gradle.
// The app already provides newer ones, and the old ones drag in many stale downloads, so drop those blocks.
// Runs on npm postinstall; safe to run repeatedly.
const fs = require('fs');
const path = require('path');

for (const pkg of ['whisper.rn', 'react-native-health-connect']) {
  const file = path.join(process.cwd(), 'node_modules', pkg, 'android', 'build.gradle');
  if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const out = src.replace(/^buildscript \{[\s\S]*?\n\}\n/m, '');
  if (out !== src) fs.writeFileSync(file, out);
}
