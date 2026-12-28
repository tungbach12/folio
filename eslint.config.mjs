import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default [
    {
        ignores: [
            '.agent/**',
            'src/bg/data/**',
            'node_modules/**',
            'dist/**',
            'tmp/**',
            'out-tsc/**'
        ]
    },
    {
        files: ['**/*.{js,mjs,cjs}'],
        rules: {
            ...js.configs.recommended.rules,
            'no-unused-vars': ['error', {
                args: 'after-used',
                argsIgnorePattern: '^_',
                varsIgnorePattern: '^_',
                caughtErrors: 'none'
            }]
        },
        linterOptions: { reportUnusedDisableDirectives: 'error' }
    },
    ...tseslint.configs.recommended.map(config => ({
        ...config,
        files: ['src/**/*.{ts,tsx}', 'vite.config.mts', 'vite.sw.config.mts', 'vite.fg.config.mts', 'vitest.config.mts']
    })),
    {
        files: ['src/**/*.{ts,tsx}', 'vite.config.mts', 'vite.sw.config.mts', 'vite.fg.config.mts', 'vitest.config.mts'],
        languageOptions: {
            globals: { ...globals.browser, ...globals.serviceworker, chrome: 'readonly' }
        },
        rules: {
            '@typescript-eslint/no-unused-vars': ['error', {
                argsIgnorePattern: '^_',
                varsIgnorePattern: '^_'
            }]
        }
    },
    {
        files: ['eslint.config.mjs', 'scripts/**/*.mjs'],
        languageOptions: { globals: globals.nodeBuiltin, sourceType: 'module' }
    },
    {
        files: ['tests/**/*.cjs'],
        languageOptions: { globals: globals.node, sourceType: 'commonjs' }
    }
];
