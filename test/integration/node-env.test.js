import { test } from 'node:test';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const nodeConfig = fileURLToPath(new URL('../../index.js', import.meta.url));
const browserConfig = fileURLToPath(new URL('../../browser.js', import.meta.url));

async function nodeEnvWarnings(configFile, code, filePath) {
  const eslint = new ESLint({ overrideConfigFile: configFile });
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter(message => message.ruleId === 'no-restricted-syntax');
}

const flagged = [
  ['dot access', "if (process.env.NODE_ENV === 'production') {}"],
  ['bracket access', "if (process.env['NODE_ENV'] === 'production') {}"],
  ['destructuring', 'const { NODE_ENV } = process.env;'],
  ['destructuring with a default', "const { NODE_ENV = 'development' } = process.env;"],
  ['destructuring with a rename', 'const { NODE_ENV: environment } = process.env;'],
];

const allowed = [
  ['other env variables', 'const { ENVIRONMENT } = process.env; const target = process.env.TARGET;'],
  ['a computed key held in a variable', 'const NODE_ENV = "TARGET"; const target = process.env[NODE_ENV];'],
  ['Vite build mode', 'const isDev = import.meta.env.DEV; const mode = import.meta.env.MODE;'],
];

for (const [name, configFile] of [
  ['node', nodeConfig],
  ['browser', browserConfig],
]) {
  for (const extension of ['js', 'ts']) {
    const filePath = `src/example.${extension}`;

    for (const [label, code] of flagged) {
      test(`${name} config warns on NODE_ENV ${label} in .${extension} files`, async () => {
        const warnings = await nodeEnvWarnings(configFile, code, filePath);
        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0].severity, 1);
        assert.match(warnings[0].message, /NODE_ENV/);
      });
    }

    for (const [label, code] of allowed) {
      test(`${name} config allows ${label} in .${extension} files`, async () => {
        assert.deepStrictEqual(await nodeEnvWarnings(configFile, code, filePath), []);
      });
    }
  }
}
