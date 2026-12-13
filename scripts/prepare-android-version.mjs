import { readFile, writeFile } from 'node:fs/promises';

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const match = String(packageJson.version).match(/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
if (!match) {
  throw new Error(`Expected a semver package version, received: ${packageJson.version}`);
}

const [, majorText, minorText, patchText] = match;
const major = Number(majorText);
const minor = Number(minorText);
const patch = Number(patchText);
const versionCode = major * 10000 + minor * 100 + patch;
if (!Number.isSafeInteger(versionCode) || versionCode < 1 || versionCode > 2100000000) {
  throw new Error(`Version ${packageJson.version} cannot be represented as an Android versionCode`);
}

const gradlePath = new URL('../android/app/build.gradle', import.meta.url);
let gradle = await readFile(gradlePath, 'utf8');
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+['"][^'"]+['"]/.test(gradle)) {
  throw new Error('Could not find Android versionCode/versionName in android/app/build.gradle');
}
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+['"][^'"]+['"]/, `versionName "${packageJson.version}"`);
await writeFile(gradlePath, gradle);
console.log(`Android version set to ${packageJson.version} (versionCode ${versionCode})`);
