#!/usr/bin/env node
// =============================================================
//  画像リストを作り直すスクリプト（Node.js 版）
//  使い方：  node tools/update-list.js
//  photos/family・photos/opanchu・photos/gohan の中身を調べて
//  photos/list.js を作り直します。
//  （Mac は update-list-mac.command、Windows は update-list-windows.bat を
//    ダブルクリックするだけでも同じことができます）
// =============================================================
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const FOLDERS = ['family', 'opanchu', 'gohan'];
const EXTS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'heic', 'heif', 'mp4', 'mov', 'm4v', 'webm'];

const extOf = (name) => {
  const i = name.lastIndexOf('.');
  return i <= 0 ? '' : name.slice(i + 1).toLowerCase();
};
const baseOf = (name) => {
  const i = name.lastIndexOf('.');
  return i <= 0 ? name : name.slice(0, i);
};

// 並び順：英字の大文字小文字は区別しない・数字は数として比べる（2 → 10 の順）
const sortKey = (name) =>
  name
    .replace(/[A-Z]/g, (c) => c.toLowerCase())
    .replace(/[0-9]+/g, (d) => (d.length < 10 ? d.padStart(10, '0') : d)) +
  '\t' +
  name;
const compare = (a, b) => Buffer.compare(Buffer.from(sortKey(a)), Buffer.from(sortKey(b)));
const jsonEscape = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

const hasSips = (() => {
  if (process.platform !== 'darwin') return false;
  try {
    execFileSync('which', ['sips'], { stdio: 'ignore' });
    return true;
  } catch (e) {
    return false;
  }
})();

const result = {};
for (const folder of FOLDERS) {
  const dir = path.join(ROOT, 'photos', folder);
  let names = [];
  try {
    names = fs.readdirSync(dir);
  } catch (e) {
    names = [];
  }
  names = names.filter(
    (n) =>
      !n.startsWith('.') &&
      !/[\x00-\x1f]/.test(n) &&
      EXTS.includes(extOf(n)) &&
      fs.statSync(path.join(dir, n)).isFile()
  );

  const list = [];
  for (const n of names) {
    const ext = extOf(n);
    if (ext === 'heic' || ext === 'heif') {
      const base = baseOf(n);
      const hasJpg = names.some((m) => baseOf(m) === base && (extOf(m) === 'jpg' || extOf(m) === 'jpeg'));
      if (hasJpg) continue; // 同じ名前の JPG があればそちらを使う
      if (hasSips) {
        try {
          execFileSync('sips', ['-s', 'format', 'jpeg', path.join(dir, n), '--out', path.join(dir, base + '.jpg')], {
            stdio: 'ignore',
          });
          console.log(`HEIC を JPG に変換しました: ${folder}/${base}.jpg`);
          list.push(base + '.jpg');
          continue;
        } catch (e) {
          /* 変換できなければ下の注意を出す */
        }
      }
      console.log(
        `【注意】HEIC形式の写真があります（${folder}/${n}）。iPhone 以外では表示されないことがあるので、JPEG にするのがおすすめです。`
      );
    }
    list.push(n);
  }
  result[folder] = list.sort(compare);
}

let out = '// 自動で作られるファイルです（update-list を実行すると作り直されます）。手で書きかえなくてOK。\n';
out += 'window.PHOTO_LIST = {\n';
FOLDERS.forEach((folder, i) => {
  const comma = i < FOLDERS.length - 1 ? ',' : '';
  const items = result[folder];
  if (items.length === 0) {
    out += `  "${folder}": []${comma}\n`;
    return;
  }
  out += `  "${folder}": [\n`;
  items.forEach((n, j) => {
    out += `    "${jsonEscape(n)}"${j < items.length - 1 ? ',' : ''}\n`;
  });
  out += `  ]${comma}\n`;
});
out += '};\n';

fs.mkdirSync(path.join(ROOT, 'photos'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'photos', 'list.js'), out);

for (const folder of FOLDERS) console.log(`${folder}: ${result[folder].length} 件`);
console.log('できました！ photos/list.js を作り直しました。');
