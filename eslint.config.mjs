import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'app.js', 'firebase-client.js', 'vite.config.js'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
