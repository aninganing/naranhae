const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

const rawText = {
  name: 'react-native',
  importNames: ['Text'],
  message: '글자는 공용 T 컴포넌트(@/ui/T)로 그린다.',
};

module.exports = defineConfig([
  expo,
  { ignores: ['dist/*', '.expo/*', 'ios/*', 'android/*'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/ui/T.tsx', 'src/domain/**'],
    rules: { 'no-restricted-imports': ['error', { paths: [rawText] }] },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/theme/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^(#[0-9a-f]{3,8}$|rgba?[(]|hsla?[(])/i]',
          message: '색은 theme 토큰을 쓴다.',
        },
      ],
    },
  },
  {
    // Metro는 글꼴 같은 파일을 require로 묶는다.
    files: ['src/theme/fontFiles*.ts'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(react|react-dom|react-native|firebase|expo)([-/].*)?$|^@(react-native|firebase|expo)',
              message: 'domain은 React, RN, Firebase를 쓰지 않는 순수 함수만 둔다.',
            },
            {
              regex: '^@/(app|features|sync|ui|theme)(/|$)',
              message: 'domain은 다른 폴더에 기대지 않는다.',
            },
          ],
        },
      ],
    },
  },
]);
