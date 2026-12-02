import browserslist from 'browserslist';

// Rolling support query: browsers released in the last 12 months, plus the
// current Firefox ESR. Keep in sync with the `plugin/no-unsupported-browser-features`
// browsers option in .stylelintrc.json.
const rollingQuery = 'last 1 year';
const browserslistQuery = [rollingQuery, 'Firefox ESR'];

// `Firefox ESR` resolves from data built into browserslist, so only the rolling
// query shows whether caniuse-lite data is stale.
if (browserslist(rollingQuery).length === 0) {
  throw new Error(
    `browserslist query "${rollingQuery}" resolved to no browsers, so caniuse-lite data is out of date. ` +
      'Update it (npx update-browserslist-db@latest).',
  );
}

export default browserslistQuery;
