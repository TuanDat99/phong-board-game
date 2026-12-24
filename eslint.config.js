// ESLint: bắt biến chưa khai báo (lỗi) và biến/hàm thừa (cảnh báo). Chạy: npm run lint
const js = require('@eslint/js');
const globals = require('globals');

// biến toàn cục mà các file của trang dùng chung với nhau (mỗi file là một <script> thường)
const shared = { tr: 'readonly', Common: 'readonly', TTR: 'readonly', TTRArt: 'readonly', TTRUI: 'readonly', LL: 'readonly', LLArt: 'readonly', LLUI: 'readonly', HK: 'readonly', HKArt: 'readonly', HKUI: 'readonly', HKLive: 'readonly', SG: 'readonly', SGArt: 'readonly', SGUI: 'readonly', SGFx: 'readonly', SGFlat: 'readonly', SGBoard: 'readonly', SGModels: 'readonly', SGPanel: 'readonly', SGGuide: 'readonly', THREE: 'readonly' };

module.exports = [
  { ignores: ['node_modules/**', 'test-results/**', 'playwright-report/**', 'games/ttr/map-pos.js', 'shared/vendor/**', 'assets/**'] },
  js.configs.recommended,
  {
    files: ['games/**/*.js', 'shared/**/*.js', 'hub/**/*.js', 'tests/e2e/bots.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: Object.assign({}, globals.browser, shared) },
    rules: { 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }], 'no-empty': ['error', { allowEmptyCatch: true }] }
  },
  {
    files: ['tests/**/*.js', 'tools/**/*.js', '*.config.js'],
    ignores: ['tests/e2e/bots.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: Object.assign({}, globals.node, shared) },
    rules: { 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }] }
  },
  // hàm trong page.evaluate(...) chạy trong trình duyệt
  { files: ['tests/e2e/**/*.spec.js'], languageOptions: { globals: Object.assign({}, globals.browser, shared) } }
];
