import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import { hsWebTeamPlugin } from '../../../plugins/hs-web-team/index.js';
import { noUnnecessaryFieldProperties as rule } from '../../../plugins/hs-web-team/rules/no-unnecessary-field-properties.js';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'script',
  },
});

const wrap = body => `[${body}]`;

describe('cms-fields config', () => {
  it('enables the registered rule for fields.json only', () => {
    const config = hsWebTeamPlugin.configs['cms-fields'];
    assert.deepEqual(config.files, ['**/fields.json']);
    assert.equal(config.rules['hs-web-team/no-unnecessary-field-properties'], 'error');
    assert.ok(hsWebTeamPlugin.rules['no-unnecessary-field-properties']);
    assert.equal(hsWebTeamPlugin.configs.recommended.rules['hs-web-team/no-unnecessary-field-properties'], undefined);
  });
});

describe('no-unnecessary-field-properties', () => {
  it('ignores non-default values and unknown field types', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [
        { code: wrap('{ "type": "text", "required": true }') },
        { code: wrap('{ "type": "boolean", "default": true }') },
        { code: wrap('{ "type": "image", "responsive": false }') },
        { code: wrap('{ "required": false }') },
        { code: wrap('{ "type": "text", "display_width": "half_width" }') },
      ],
      invalid: [],
    });
  });

  it('reports each default value with the key and value', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [],
      invalid: [
        {
          code: wrap('{ "type": "text", "required": false }'),
          output: wrap('{ "type": "text"  }'),
          errors: [{ messageId: 'unnecessary', data: { key: 'required', value: 'false' } }],
        },
        {
          code: wrap('{ "type": "image", "responsive": true, "show_loading": false }'),
          output: wrap('{ "type": "image" , "show_loading": false }'),
          errors: [{ messageId: 'unnecessary' }, { messageId: 'unnecessary' }],
        },
        {
          code: wrap('{ "required": false, "type": "text" }'),
          output: wrap('{  "type": "text" }'),
          errors: [{ messageId: 'unnecessary', data: { key: 'required', value: 'false' } }],
        },
        {
          code: wrap('{ "type": "text", "display_width": null }'),
          output: wrap('{ "type": "text"  }'),
          errors: [{ messageId: 'unnecessary', data: { key: 'display_width', value: 'null' } }],
        },
      ],
    });
  });

  it('checks base defaults for field types without their own entry', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [{ code: wrap('{ "type": "number", "required": true }') }],
      invalid: [
        {
          code: wrap('{ "type": "constructor", "required": false }'),
          output: wrap('{ "type": "constructor"  }'),
          errors: [{ messageId: 'unnecessary' }],
        },
        {
          code: wrap('{ "type": "number", "required": false }'),
          output: wrap('{ "type": "number"  }'),
          errors: [{ messageId: 'unnecessary', data: { key: 'required', value: 'false' } }],
        },
      ],
    });
  });

  it('checks choice and embed specific defaults', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [
        { code: wrap('{ "type": "choice", "multiple": true, "display": "radio" }') },
        { code: wrap('{ "type": "embed", "supported_oembed_types": ["photo", "video"] }') },
        { code: wrap('{ "type": "embed", "supported_oembed_types": ["rich", "link", "video", "photo"] }') },
      ],
      invalid: [
        {
          code: wrap('{ "type": "choice", "multiple": false }'),
          output: wrap('{ "type": "choice"  }'),
          errors: [{ messageId: 'unnecessary', data: { key: 'multiple', value: 'false' } }],
        },
        {
          code: wrap('{ "type": "choice", "display": "select" }'),
          output: wrap('{ "type": "choice"  }'),
          errors: [{ messageId: 'unnecessary', data: { key: 'display', value: '"select"' } }],
        },
        {
          code: wrap('{ "type": "embed", "supported_oembed_types": ["photo", "video", "link", "rich"] }'),
          output: wrap('{ "type": "embed"  }'),
          errors: [
            {
              messageId: 'unnecessary',
              data: { key: 'supported_oembed_types', value: '["photo","video","link","rich"]' },
            },
          ],
        },
      ],
    });
  });

  it('removes whole lines when the property sits on its own line', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [],
      invalid: [
        {
          code: ['[{', '  "type": "boolean",', '  "default": false,', '  "name": "flag"', '}]'].join('\n'),
          output: ['[{', '  "type": "boolean",', '  "name": "flag"', '}]'].join('\n'),
          errors: [{ messageId: 'unnecessary' }],
        },
        {
          code: ['[{', '  "type": "text",', '  "required": false, "name": "x"', '}]'].join('\n'),
          output: ['[{', '  "type": "text"', '  , "name": "x"', '}]'].join('\n'),
          errors: [{ messageId: 'unnecessary' }],
        },
        {
          code: ['[{', '  "type": "group",', '  "name": "g",', '  "locked": false', '}]'].join('\n'),
          output: ['[{', '  "type": "group",', '  "name": "g"', '}]'].join('\n'),
          errors: [{ messageId: 'unnecessary' }],
        },
      ],
    });
  });
});
