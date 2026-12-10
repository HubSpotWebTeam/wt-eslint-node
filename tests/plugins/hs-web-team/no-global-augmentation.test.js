import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { noGlobalAugmentation as rule } from '../../../plugins/hs-web-team/rules/no-global-augmentation.js';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parser: tseslint.parser,
  },
});

describe('no-global-augmentation', () => {
  it('flags any declare global block, whatever it augments', () => {
    ruleTester.run('no-global-augmentation', rule, {
      valid: [],
      invalid: [
        {
          code: 'declare global { interface Window { Highcharts: unknown } }\nexport {};',
          errors: [{ messageId: 'globalAugmentation' }],
        },
        {
          code: 'declare global { var featureFlags: string[]; }\nexport {};',
          errors: [{ messageId: 'globalAugmentation' }],
        },
      ],
    });
  });

  it('does not flag a local type read at the point of use', () => {
    ruleTester.run('no-global-augmentation', rule, {
      valid: [
        'type WindowWithHighcharts = Window & { Highcharts?: unknown };\nexport const getHighcharts = () => (window as WindowWithHighcharts).Highcharts;',
      ],
      invalid: [],
    });
  });

  it('does not flag module or namespace declarations', () => {
    ruleTester.run('no-global-augmentation', rule, {
      valid: ["declare module 'some-untyped-package';", 'namespace Shapes { export const sides = 4; }'],
      invalid: [],
    });
  });
});
