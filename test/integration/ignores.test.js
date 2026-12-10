import { test } from 'node:test';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const nodeConfig = fileURLToPath(new URL('../../index.js', import.meta.url));
const browserConfig = fileURLToPath(new URL('../../browser.js', import.meta.url));

async function isIgnored(configFile, filePath) {
  const eslint = new ESLint({ overrideConfigFile: configFile });
  return eslint.isPathIgnored(filePath);
}

for (const [name, configFile] of [
  ['node', nodeConfig],
  ['browser', browserConfig],
]) {
  test(`${name} config lints source files in a nested build/ folder`, async () => {
    assert.strictEqual(await isIgnored(configFile, 'scripts/build/generate-docs.ts'), false);
    assert.strictEqual(await isIgnored(configFile, 'scripts/build/__tests__/generate-docs.test.ts'), false);
  });

  test(`${name} config ignores dist/ output at any depth`, async () => {
    assert.strictEqual(await isIgnored(configFile, 'dist/index.js'), true);
    assert.strictEqual(await isIgnored(configFile, 'packages/app/dist/index.js'), true);
  });
}

test('browser config ignores root-level build/ output', async () => {
  assert.strictEqual(await isIgnored(browserConfig, 'build/static/js/main.js'), true);
});
