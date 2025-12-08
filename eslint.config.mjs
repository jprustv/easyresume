import nextPlugin from 'eslint-config-next';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

const config = [
  // Next.js baseline, includes Next rules and settings
  ...nextPlugin,
  // Register the TypeScript plugin and parser so TypeScript-specific rules
  // such as `@typescript-eslint/no-var-requires` are defined and available
  // for disable comments. Avoid `tsPlugin.configs.recommended` here since
  // that may include legacy `extends` fields which aren't compatible with
  // the flat config system; instead prefer to register the plugin directly.
  // Override language parsing to use the TypeScript parser so TS rules
  // and plugins are correctly applied across the codebase.
  {
    plugins: { '@typescript-eslint': tsPlugin },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
  },
  // Ignore auto-generated coverage artifacts from tests. The `ignores`
  // property is supported by the flat config and replaces `.eslintignore`.
  {
    ignores: ['coverage/**'],
  },
];

export default config;
