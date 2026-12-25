// Shared by eslint.config.js and eslint-rules.test.ts so the tested rules are the shipped rules.
import boundaries from 'eslint-plugin-boundaries'
import tseslint from 'typescript-eslint'

const LAYERS = 'Allowed direction: app -> pages -> features -> integrations -> shared.'

export const boundariesConfig = {
  files: ['**/*.{ts,tsx}'],
  languageOptions: { parser: tseslint.parser },
  plugins: { boundaries },
  settings: {
    'import/resolver': { typescript: { alwaysTryTypes: true } },
    'boundaries/elements': [
      { type: 'app', pattern: 'src/app' },
      { type: 'pages', pattern: 'src/pages/*' },
      { type: 'features', pattern: 'src/features/*' },
      { type: 'integrations', pattern: 'src/integrations' },
      { type: 'shared', pattern: 'src/shared' },
    ],
  },
  rules: {
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        message: `{{from.element.types}} must not import {{to.element.types}}. ${LAYERS} Move the code down to a lower layer or pass it in from the caller.`,
        policies: [
          { from: { element: { type: 'app' } }, allow: { to: { element: { type: ['pages', 'features', 'integrations', 'shared'] } } } },
          { from: { element: { type: 'pages' } }, allow: { to: { element: { type: ['features', 'integrations', 'shared'] } } } },
          { from: { element: { type: 'features' } }, allow: { to: { element: { type: ['features', 'integrations', 'shared'] } } } },
          { from: { element: { type: 'integrations' } }, allow: { to: { element: { type: 'shared' } } } },
          {
            disallow: { to: { element: { type: 'features', fileInternalPath: '!index.{ts,tsx}' } } },
            message: 'Import a feature only through its index.ts, not its internal files. Export what you need from that feature\'s index.ts.',
          },
        ],
      },
    ],
  },
}

// no-warning-comments cannot take a custom message; the lint script prints how to fix it.
export const todoRule = {
  'no-warning-comments': ['error', { terms: ['todo', 'fixme'], location: 'anywhere' }],
}
