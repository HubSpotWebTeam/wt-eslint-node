const BASE_DEFAULTS = {
  display_width: null,
  required: false,
  locked: false,
  help_text: '',
  inline_help_text: '',
};

// Values equivalent to omitting the property, vetted against a DEV sandbox pull and the PROD mirror.
// Deliberately excluded: text/richtext `default: ""` (omitted is undefined in JS),
// icon_set and the supported_* lists (HubSpot may change them).
const DEFAULTS_BY_FIELD_TYPE = {
  text: {
    validation_regex: '',
    allow_new_line: false,
    show_emoji_picker: false,
    placeholder: '',
    validation_error_message: '',
  },
  richtext: {},
  image: { responsive: false, show_loading: false, resizable: true },
  boolean: { default: false, display: 'checkbox' },
  group: { tab: 'CONTENT', expanded: false, group_occurrence_meta: null },
  choice: { reordering_enabled: true, multiple: false, display: 'select', preset: null, placeholder: '' },
  embed: { show_preview: true, resizable: true },
  link: { show_advanced_rel_options: false },
  number: { display: 'text', step: 1 },
  font: { load_external_fonts: true },
  videoplayer: { show_advanced_options: false, show_preview: true, resizable: true },
  border: { allow_custom_border_sides: false, default: {} },
  file: { picker: 'file', default: null },
  tag: { tag_value: 'SLUG' },
  datetime: { step: 30, default: null },
  logo: { show_loading: false },
  alignment: { alignment_direction: 'BOTH', default: {} },
  email: { allow_custom_email_addresses: true, default: null },
  spacing: { default: {} },
  textalignment: { default: {} },
  gradient: { default: {} },
  simplemenu: { default: [] },
  cta: { default: null },
  date: { default: null },
  menu: { default: null },
  page: { default: null },
  blog: { default: null },
  hubdbtable: { default: null },
  backgroundimage: { default: null },
  crmobject: { default: null, display_properties: [], properties_to_fetch: [] },
};

const KEY_TYPES = new Set(['Literal', 'JSONLiteral']);
const ARRAY_TYPES = new Set(['ArrayExpression', 'JSONArrayExpression']);
const OBJECT_TYPES = new Set(['ObjectExpression', 'JSONObjectExpression']);

function findProperty(objectNode, key) {
  return objectNode.properties.findIndex(
    property => property.key && KEY_TYPES.has(property.key.type) && property.key.value === key,
  );
}

function getDefaults(objectNode, fieldType) {
  const defaults = {
    ...BASE_DEFAULTS,
    ...(Object.hasOwn(DEFAULTS_BY_FIELD_TYPE, fieldType) ? DEFAULTS_BY_FIELD_TYPE[fieldType] : {}),
  };

  if (fieldType === 'choice') {
    const multipleIndex = findProperty(objectNode, 'multiple');
    const multipleValue = multipleIndex === -1 ? undefined : objectNode.properties[multipleIndex].value;
    if (multipleValue && KEY_TYPES.has(multipleValue.type) && multipleValue.value === true) {
      defaults.default = [];
    }
  }

  if (fieldType === 'group' && findProperty(objectNode, 'occurrence') === -1) {
    defaults.default = {};
  }

  return defaults;
}

function matchesDefault(valueNode, defaultValue) {
  if (Array.isArray(defaultValue)) {
    return (
      ARRAY_TYPES.has(valueNode.type) &&
      valueNode.elements.length === defaultValue.length &&
      valueNode.elements.every((element, index) => element && element.value === defaultValue[index])
    );
  }
  if (defaultValue !== null && typeof defaultValue === 'object') {
    return OBJECT_TYPES.has(valueNode.type) && valueNode.properties.length === 0;
  }
  return KEY_TYPES.has(valueNode.type) && valueNode.value === defaultValue;
}

export const noUnnecessaryFieldProperties = {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Disallow CMS field properties that are set to their HubSpot default value',
    },
    messages: {
      unnecessary: 'Unnecessary value provided for {{key}}: {{value}} is already the default value',
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    function checkObject(node) {
      const typeIndex = findProperty(node, 'type');
      if (typeIndex === -1) return;

      const fieldType = node.properties[typeIndex].value.value;
      const defaults = getDefaults(node, fieldType);

      for (const [key, defaultValue] of Object.entries(defaults)) {
        const propertyIndex = findProperty(node, key);
        if (propertyIndex === -1) continue;

        const property = node.properties[propertyIndex];
        if (!matchesDefault(property.value, defaultValue)) continue;

        context.report({
          node: property,
          messageId: 'unnecessary',
          data: { key, value: JSON.stringify(defaultValue) },
          *fix(fixer) {
            const prevToken = sourceCode.getTokenBefore(property);
            const nextToken = sourceCode.getTokenAfter(property);

            const lastTokenOnLine = nextToken.value === ',' ? sourceCode.getTokenAfter(nextToken) : nextToken;
            const canDeleteLine =
              prevToken.loc.end.line < property.loc.start.line &&
              lastTokenOnLine.loc.start.line > property.loc.end.line &&
              (nextToken.value === ',' || nextToken.value === '}');

            if (canDeleteLine) {
              yield fixer.removeRange([
                sourceCode.getIndexFromLoc({ line: property.loc.start.line, column: 0 }),
                sourceCode.getIndexFromLoc({ line: property.loc.start.line + 1, column: 0 }),
              ]);

              if (propertyIndex === node.properties.length - 1 && prevToken.value === ',') {
                yield fixer.remove(prevToken);
              }

              return;
            }

            yield fixer.remove(property);

            if (nextToken.value === ',' && propertyIndex === 0) {
              yield fixer.remove(nextToken);
            }

            if (prevToken.value === ',') {
              yield fixer.remove(prevToken);
            }
          },
        });
      }
    }

    return {
      ObjectExpression: checkObject,
      JSONObjectExpression: checkObject,
    };
  },
};
