const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const projectDir = path.resolve(__dirname, '../..');
const publicJson = [
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    '.vscode/settings.json',
    '.vscode/extensions.json',
    'src/manifest.json',
    'src/_locales/en/messages.json',
    'src/_locales/zh_CN/messages.json',
    'src/_locales/zh_TW/messages.json'
];

for (const file of publicJson) {
    test(`${file} contains valid JSON`, () => {
        JSON.parse(fs.readFileSync(path.join(projectDir, file), 'utf8'));
    });
}
