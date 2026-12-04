import globals from 'globals';

// Underscore-prefixed HubSpot platform globals (e.g. window._hsq, window._hsg.__ip_lookup).
// Exported so consuming projects can extend this list with their own no-underscore-dangle
// allowances without duplicating the shared entries, e.g.:
//   allow: [...underscoreDangleAllowlist, 'myProjectGlobal']
export const underscoreDangleAllowlist = ['_hsg', '_hsp', '_hsq', '__ip_lookup'];

export const nodeGlobals = { ...globals.node, ...globals.es2022, ...globals.jest };

export const browserGlobals = {
  ...globals.browser,
  ...globals.es2021,
  ...globals.jest,
  $: true,
  jQuery: true,
  Invoca: true,
};

const nodeEnvMessage =
  'Do not read NODE_ENV: always run Node.js with NODE_ENV=production. Use ENVIRONMENT/TARGET/IS_OFFLINE for the ' +
  "environment, and the bundler's mode (__DEV__, import.meta.env.DEV) for the build type. See " +
  'https://docs.hubwt.com/docs/developers/standards-and-practices/coding-standards/javascript-standards/#always-run-nodejs-with-node_envproduction';

// `no-restricted-syntax` entries replace rather than merge across flat-config objects,
// so a project that sets its own selectors must spread these back in to keep the warning.
export const restrictedSyntax = [
  {
    selector:
      "MemberExpression[object.object.name='process'][object.property.name='env']" +
      ":matches([computed=false][property.name='NODE_ENV'], [computed=true][property.value='NODE_ENV'])",
    message: nodeEnvMessage,
  },
  {
    selector:
      "VariableDeclarator[init.object.name='process'][init.property.name='env'] > ObjectPattern > Property[key.name='NODE_ENV']",
    message: nodeEnvMessage,
  },
];

export const nodeBaseRules = {
  'no-console': ['error', { allow: ['info', 'warn', 'error'] }],
  camelcase: 'off',
  'comma-dangle': ['warn', 'always-multiline'],
  'arrow-parens': 0,
  'no-plusplus': 0,
  'no-underscore-dangle': ['error', { allow: ['__dirname', '__filename'] }],
  'no-confusing-arrow': 0,
  'import/no-unresolved': 0,
  'import/prefer-default-export': 0,
  'no-trailing-spaces': ['error', { skipBlankLines: true }],
  'no-unused-expressions': ['warn', { allowTernary: true }],
  'max-len': [2, { code: 120, ignoreStrings: true, ignoreTemplateLiterals: true }],
  'operator-linebreak': 0,
  'implicit-arrow-linebreaks': 0,
  'implicit-arrow-linebreak': 0,
  'object-curly-newline': 0,
  'newline-per-chained-call': 0,
  indent: 0,
  'function-paren-newline': 0,
  'max-params': ['warn', { max: 3 }],
  'no-restricted-syntax': ['warn', ...restrictedSyntax],
};

export const browserBaseRules = {
  'comma-dangle': ['warn', 'always-multiline'],
  'no-param-reassign': ['warn', { props: false }],
  'arrow-parens': 0,
  'no-plusplus': 0,
  'no-console': ['error', { allow: ['warn', 'error'] }],
  'no-confusing-arrow': 0,
  'no-underscore-dangle': ['error', { allow: underscoreDangleAllowlist }],
  'no-trailing-spaces': ['error', { skipBlankLines: true }],
  'no-unused-expressions': ['warn', { allowTernary: true }],
  'max-len': [2, { code: 120, ignoreStrings: true, ignoreTemplateLiterals: true }],
  'operator-linebreak': 0,
  'implicit-arrow-linebreak': 0,
  indent: 0,
  'object-curly-newline': 0,
  'function-paren-newline': 0,
  'nonblock-statement-body-position': 0,
  'max-params': ['warn', { max: 3 }],
  'no-restricted-syntax': ['warn', ...restrictedSyntax],
};
