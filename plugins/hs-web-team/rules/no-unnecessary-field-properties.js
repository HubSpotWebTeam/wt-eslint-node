const BASE_DEFAULTS = {
  display_width: null,
  required: false,
  locked: false,
};

// https://developers.hubspot.com/docs/cms/reference/fields/module-theme-fields
const DEFAULTS_BY_FIELD_TYPE = {
  text: {
    ...BASE_DEFAULTS,
    validation_regex: '',
    allow_new_line: false,
    show_emoji_picker: false,
  },
  image: {
    ...BASE_DEFAULTS,
    responsive: true,
    show_loading: false,
  },
  boolean: {
    ...BASE_DEFAULTS,
    default: false,
  },
  group: { ...BASE_DEFAULTS },
  choice: {
    ...BASE_DEFAULTS,
    reordering_enabled: false,
    multiple: false,
    display: 'select',
  },
  richtext: { ...BASE_DEFAULTS },
  embed: {
    supported_oembed_types: ['photo', 'video', 'link', 'rich'],
  },
};

const KEY_TYPES = new Set(['Literal', 'JSONLiteral']);
const ARRAY_TYPES = new Set(['ArrayExpression', 'JSONArrayExpression']);

function findProperty(objectNode, key) {
  return objectNode.properties.findIndex(
    property => property.key && KEY_TYPES.has(property.key.type) && property.key.value === key,
  );
}

function matchesDefault(valueNode, defaultValue) {
  if (Array.isArray(defaultValue)) {
    return (
      ARRAY_TYPES.has(valueNode.type) &&
      valueNode.elements.length === defaultValue.length &&
      valueNode.elements.every((element, index) => element && element.value === defaultValue[index])
    );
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
      const defaults = Object.hasOwn(DEFAULTS_BY_FIELD_TYPE, fieldType)
        ? DEFAULTS_BY_FIELD_TYPE[fieldType]
        : BASE_DEFAULTS;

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
