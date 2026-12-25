// สร้างเวอร์ชัน static (ไม่พึ่ง Apps Script) ของหน้าเว็บลงโฟลเดอร์ docs/ สำหรับ host บน GitHub Pages
// รันใหม่ทุกครั้งที่แก้ index.html / script / styles แล้วต้องการอัปเดตเว็บที่ฝากไว้ข้างนอก
// ใช้งาน:  node build-static.js
const fs = require('fs');

const strip = s => s.replace(/^﻿/, '');
// หาไฟล์ต้นฉบับ: โฟลเดอร์ปัจจุบันก่อน แล้วค่อยดูใน ../GAS (ชื่อ index.html หรือ index.txt)
const pick = (...c) => { const f = c.find(p => fs.existsSync(p)); if (!f) throw new Error('ไม่พบไฟล์: ' + c.join(' หรือ ')); return f; };
// ระบุโฟลเดอร์โค้ด Apps Script เองได้:  node build-static.js "../oma-apps-script/apps/OMA Report"
const SRC = process.argv[2] || '../GAS';
const html0 = strip(fs.readFileSync(pick('index.html', 'index.txt', SRC + '/index.html', SRC + '/index.txt'), 'utf8'));
const style = strip(fs.readFileSync(pick('styles', SRC + '/styles', SRC + '/styles.txt'), 'utf8')).replace(/^<style>\n?/, '').replace(/<\/style>\s*$/, '');
const script = strip(fs.readFileSync(pick('script', SRC + '/script', SRC + '/script.txt'), 'utf8')).replace(/^<script>\n?/, '').replace(/<\/script>\s*$/, '');

// แท็ก PWA (manifest/ไอคอน/theme-color) ใส่เฉพาะเวอร์ชัน Vercel เท่านั้น — ไม่แตะ index.html ต้นฉบับที่ใช้กับ GAS Editor
const pwaHead = `<link rel="manifest" href="manifest.json">
<meta name="theme-color" content="#D93A2B">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Equipment Report">
`;
const pwaRegisterScript = `<script>
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
</script>
`;

// เปลี่ยน ?v= ทุกครั้งที่ build เพื่อให้ service worker/เบราว์เซอร์ดึงไฟล์ใหม่หลัง deploy
const ver = Date.now();

const html = html0
  .replace('<?!= include("styles") ?>', `<link rel="stylesheet" href="styles.css?v=${ver}">`)
  .replace('<?!= include("script") ?>', `<script src="script.js?v=${ver}"></script>`)
  // ไฟล์ย่อยอื่นๆ (workpage, theme, tidy, quick) ใส่ลงในหน้าโดยตรง
  .replace(/<\?!= include\("([\w-]+)"\) \?>/g, (m, n) => strip(fs.readFileSync(pick(n, SRC + '/' + n, SRC + '/' + n + '.txt', SRC + '/' + n + '.html'), 'utf8')))
  .replace('</head>', () => pwaHead + '</head>')
  .replace(/<\/body>(?![\s\S]*<\/body>)/, () => pwaRegisterScript + '</body>');
if (/<\?[!=]/.test(html)) throw new Error('ยังมีคำสั่งของ Apps Script ค้างอยู่ในหน้า');

if (!fs.existsSync('docs')) fs.mkdirSync('docs');
fs.writeFileSync('docs/styles.css', style);
fs.writeFileSync('docs/script.js', script);
fs.writeFileSync('docs/index.html', html);

console.log('✅ สร้าง docs/index.html, docs/styles.css, docs/script.js แล้ว');
console.log('   อย่าลืม commit + push แล้ว GitHub Pages จะอัปเดตให้อัตโนมัติ (ใช้เวลาสักครู่)');
