export const noGlobalAugmentation = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow `declare global` augmentation in a published package',
    },
    messages: {
      globalAugmentation:
        'A published package must not augment globals: TypeScript requires every declaration of the same global ' +
        "member to match, so this collides with any declaration in the consumer's program. Read the global through " +
        'a local type at the point of use instead, e.g. `(window as Window & { thing?: Thing }).thing`.',
    },
    schema: [],
  },

  create(context) {
    return {
      TSModuleDeclaration(node) {
        if (node.kind === 'global') {
          context.report({ node, messageId: 'globalAugmentation' });
        }
      },
    };
  },
};
