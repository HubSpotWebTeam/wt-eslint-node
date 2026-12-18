import { noAbbreviations } from './rules/no-abbreviations.js';
import { noNonLiteralConstantCase } from './rules/no-non-literal-constant-case.js';
import { noReduceAccumulatorCopy } from './rules/no-reduce-accumulator-copy.js';
import { noUnnecessaryFieldProperties } from './rules/no-unnecessary-field-properties.js';

export const hsWebTeamPlugin = {
  rules: {
    'no-abbreviations': noAbbreviations,
    'no-non-literal-constant-case': noNonLiteralConstantCase,
    'no-reduce-accumulator-copy': noReduceAccumulatorCopy,
    'no-unnecessary-field-properties': noUnnecessaryFieldProperties,
  },
};

// Self-reference allows the plugin to register itself via configs.recommended,
// following the same pattern as typescript-eslint and eslint-plugin-react.
hsWebTeamPlugin.configs = {
  recommended: {
    plugins: { 'hs-web-team': hsWebTeamPlugin },
    rules: {
      'hs-web-team/no-abbreviations': 'warn',
      'hs-web-team/no-non-literal-constant-case': 'warn',
      'hs-web-team/no-reduce-accumulator-copy': 'error',
    },
  },
};

// Opt-in: fields.json is parsed as JS, so formatting rules that assume code are disabled.
hsWebTeamPlugin.configs['cms-fields'] = {
  files: ['**/fields.json'],
  plugins: { 'hs-web-team': hsWebTeamPlugin },
  rules: {
    'no-unused-expressions': 'off',
    'quote-props': 'off',
    quotes: 'off',
    semi: 'off',
    'hs-web-team/no-unnecessary-field-properties': 'error',
  },
};
