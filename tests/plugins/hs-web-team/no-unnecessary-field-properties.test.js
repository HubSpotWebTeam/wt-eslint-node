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
const field = (type, props) => wrap(`{ "type": "${type}", ${props} }`);
const fieldWithoutLast = (type, kept = '') => wrap(`{ "type": "${type}"${kept}  }`);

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
  it('ignores non-default values and objects without a type', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [
        { code: field('text', '"required": true') },
        { code: field('boolean', '"default": true') },
        { code: field('image', '"responsive": true') },
        { code: field('choice', '"reordering_enabled": false') },
        { code: wrap('{ "required": false }') },
        { code: field('text', '"display_width": "half_width"') },
      ],
      invalid: [],
    });
  });

  it('never flags text or richtext default empty strings', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [{ code: field('text', '"default": ""') }, { code: field('richtext', '"default": ""') }],
      invalid: [],
    });
  });

  it('does not flag lists and icon sets that HubSpot may change', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [
        { code: field('embed', '"supported_oembed_types": ["photo", "video", "link", "rich"]') },
        { code: field('link', '"supported_types": ["EXTERNAL", "CONTENT"]') },
        { code: field('icon', '"icon_set": "fontawesome-5.0.10"') },
      ],
      invalid: [],
    });
  });

  it('reports each default value with the key and value', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [],
      invalid: [
        {
          code: field('text', '"required": false'),
          output: fieldWithoutLast('text'),
          errors: [{ messageId: 'unnecessary', data: { key: 'required', value: 'false' } }],
        },
        {
          code: wrap('{ "required": false, "type": "text" }'),
          output: wrap('{  "type": "text" }'),
          errors: [{ messageId: 'unnecessary', data: { key: 'required', value: 'false' } }],
        },
        {
          code: field('text', '"display_width": null'),
          output: fieldWithoutLast('text'),
          errors: [{ messageId: 'unnecessary', data: { key: 'display_width', value: 'null' } }],
        },
      ],
    });
  });

  it('uses the vetted defaults for image and choice fields', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [],
      invalid: [
        {
          code: field('image', '"responsive": false'),
          output: fieldWithoutLast('image'),
          errors: [{ messageId: 'unnecessary', data: { key: 'responsive', value: 'false' } }],
        },
        {
          code: field('choice', '"reordering_enabled": true'),
          output: fieldWithoutLast('choice'),
          errors: [{ messageId: 'unnecessary', data: { key: 'reordering_enabled', value: 'true' } }],
        },
      ],
    });
  });

  it('checks base defaults for embed and for field types without their own entry', () => {
    ruleTester.run('no-unnecessary-field-properties', rule, {
      valid: [{ code: field('number', '"required": true') }, { code: field('embed', '"locked": true') }],
      invalid: [
        {
          code: field('embed', '"required": false'),
          output: fieldWithoutLast('embed'),
          errors: [{ messageId: 'unnecessary', data: { key: 'required', value: 'false' } }],
        },
        {
          code: field('unknowntype', '"locked": false'),
          output: fieldWithoutLast('unknowntype'),
          errors: [{ messageId: 'unnecessary', data: { key: 'locked', value: 'false' } }],
        },
        {
          code: field('constructor', '"required": false'),
          output: fieldWithoutLast('constructor'),
          errors: [{ messageId: 'unnecessary' }],
        },
      ],
    });
  });

  describe('type-specific defaults', () => {
    const cases = {
      group: ['"tab": "CONTENT"', '"expanded": false', '"group_occurrence_meta": null', '"default": {}'],
      choice: ['"preset": null', '"multiple": false', '"display": "select"', '"placeholder": ""'],
      text: ['"placeholder": ""', '"validation_error_message": ""'],
      crmobject: ['"display_properties": []', '"properties_to_fetch": []', '"default": null'],
      boolean: ['"display": "checkbox"', '"default": false'],
      image: ['"resizable": true', '"show_loading": false'],
      link: ['"show_advanced_rel_options": false'],
      number: ['"display": "text"', '"step": 1'],
      font: ['"load_external_fonts": true'],
      videoplayer: ['"show_advanced_options": false', '"show_preview": true', '"resizable": true'],
      embed: ['"show_preview": true', '"resizable": true'],
      border: ['"allow_custom_border_sides": false', '"default": {}'],
      file: ['"picker": "file"', '"default": null'],
      tag: ['"tag_value": "SLUG"'],
      datetime: ['"step": 30', '"default": null'],
      logo: ['"show_loading": false'],
      alignment: ['"alignment_direction": "BOTH"', '"default": {}'],
      email: ['"allow_custom_email_addresses": true', '"default": null'],
      spacing: ['"default": {}'],
      textalignment: ['"default": {}'],
      gradient: ['"default": {}'],
      simplemenu: ['"default": []'],
      cta: ['"default": null'],
      date: ['"default": null'],
      menu: ['"default": null'],
      page: ['"default": null'],
      blog: ['"default": null'],
      hubdbtable: ['"default": null'],
      backgroundimage: ['"default": null'],
    };

    for (const [type, properties] of Object.entries(cases)) {
      for (const property of properties) {
        it(`flags ${property} on ${type}`, () => {
          ruleTester.run('no-unnecessary-field-properties', rule, {
            valid: [],
            invalid: [{ code: field(type, property), output: fieldWithoutLast(type), errors: 1 }],
          });
        });
      }
    }

    it('flags help text defaults on every field type', () => {
      ruleTester.run('no-unnecessary-field-properties', rule, {
        valid: [{ code: field('text', '"help_text": "Some help"') }],
        invalid: ['text', 'image', 'unknowntype'].flatMap(type => [
          { code: field(type, '"help_text": ""'), output: fieldWithoutLast(type), errors: 1 },
          { code: field(type, '"inline_help_text": ""'), output: fieldWithoutLast(type), errors: 1 },
        ]),
      });
    });

    it('only flags an empty group default when the group is not repeating', () => {
      ruleTester.run('no-unnecessary-field-properties', rule, {
        valid: [
          { code: field('group', '"occurrence": { "min": 1 }, "default": {}') },
          { code: field('group', '"occurrence": { "min": 1 }, "default": []') },
          { code: field('group', '"default": []') },
          { code: field('group', '"default": { "a": 1 }') },
        ],
        invalid: [
          {
            code: field('group', '"default": {}'),
            output: fieldWithoutLast('group'),
            errors: [{ messageId: 'unnecessary', data: { key: 'default', value: '{}' } }],
          },
        ],
      });
    });

    it('does not flag non-default values of the same properties', () => {
      ruleTester.run('no-unnecessary-field-properties', rule, {
        valid: [
          { code: field('group', '"tab": "STYLE"') },
          { code: field('group', '"expanded": true') },
          { code: field('number', '"step": 5') },
          { code: field('border', '"default": { "top": 1 }') },
          { code: field('simplemenu', '"default": [1]') },
          { code: field('cta', '"default": "abc"') },
          { code: field('datetime', '"step": 15') },
        ],
        invalid: [],
      });
    });

    it('flags an empty default list on a choice only when multiple is true', () => {
      ruleTester.run('no-unnecessary-field-properties', rule, {
        valid: [
          { code: field('choice', '"default": []') },
          { code: field('choice', '"multiple": true, "default": ["a"]') },
        ],
        invalid: [
          {
            code: field('choice', '"multiple": true, "default": []'),
            output: fieldWithoutLast('choice', ', "multiple": true'),
            errors: [{ messageId: 'unnecessary', data: { key: 'default', value: '[]' } }],
          },
        ],
      });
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
