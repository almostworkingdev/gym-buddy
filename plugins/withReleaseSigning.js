// Signs release builds with credentials/keystore.properties when that file exists
// (falls back to the debug key otherwise, so fresh clones still build).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// gym-buddy: release signing';
const PROPS = `${MARKER}
def gbKeystoreProps = new Properties()
def gbKeystoreFile = rootProject.file('../credentials/keystore.properties')
if (gbKeystoreFile.exists()) { gbKeystoreFile.withInputStream { gbKeystoreProps.load(it) } }
`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes(MARKER)) return cfg;
    src = src.replace(/^android \{/m, `${PROPS}\nandroid {`);
    src = src.replace(
      /signingConfigs \{\n/,
      `signingConfigs {
        release {
            if (gbKeystoreFile.exists()) {
                storeFile file(gbKeystoreProps['storeFile'])
                storePassword gbKeystoreProps['storePassword']
                keyAlias gbKeystoreProps['keyAlias']
                keyPassword gbKeystoreProps['keyPassword']
            }
        }
`,
    );
    src = src.replace(
      /(release \{\n\s*\/\/ Caution![^\n]*\n[^\n]*\n\s*)signingConfig signingConfigs\.debug/,
      '$1signingConfig gbKeystoreFile.exists() ? signingConfigs.release : signingConfigs.debug',
    );
    cfg.modResults.contents = src;
    return cfg;
  });
};
