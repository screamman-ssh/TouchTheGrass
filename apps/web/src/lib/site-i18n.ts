import { MESSAGES, type Locale } from '@ttg/core';

/** Landing-page copy. App strings (nav, stats, settings) come from @ttg/core MESSAGES. */
const en = {
  'hero.h1a': 'Take a break.',
  'hero.h1b': 'Touch the grass.',
  'hero.lead':
    'Grow grasses, ferns, and wildflowers as you doomscroll, and hatch tiny animals. A gentle reminder to go touch the real thing.',
  'hero.chrome': 'Chrome &amp; Edge (.zip)',
  'hero.firefox': 'Firefox (.zip)',
  'hero.ver': 'Chrome Web Store for Chrome and Edge · Firefox zip from GitHub Releases · works offline',
  'hero.scroll': 'Scroll to install',
  'inst.h': 'Install in 3 minutes',
  'inst.p':
    'Install from the Chrome Web Store on Chrome or Edge, or get the Firefox zip from GitHub Releases.',
  'inst.c1': 'Open the Chrome Web Store listing.',
  'inst.c2': 'Click <b>Add to Chrome</b>, then <b>Add extension</b>.',
  'inst.c3': 'Pin the grass icon to your toolbar.',
  'inst.cnote':
    'Prefer to sideload? Download and unzip <code>touchthegrass-chrome.zip</code>, open <code>chrome://extensions</code>, switch on <b>Developer mode</b> and click <b>Load unpacked</b>.',
  'inst.e1': 'Open the Chrome Web Store listing in Edge.',
  'inst.e2':
    'Click <b>Get</b> (or <b>Get extension</b>). If Edge asks to allow extensions from other stores, click <b>Allow</b>.',
  'inst.e3': 'Click <b>Add extension</b>, then pin the grass icon to your toolbar.',
  'inst.enote':
    'Prefer to sideload? Download and unzip <code>touchthegrass-chrome.zip</code>, open <code>edge://extensions</code>, switch on <b>Developer mode</b> and click <b>Load unpacked</b>.',
  'inst.f1': 'Download <code>touchthegrass-firefox.zip</code> from the latest GitHub Release.',
  'inst.f2':
    'Open <code>about:debugging#/runtime/this-firefox</code> → <b>Load Temporary Add-on</b> and pick a file from the unzipped folder (until restart).',
  'inst.f3': 'Pin the grass icon to your toolbar.',
  'inst.fnote':
    'A signed listing on Firefox Add-ons will install permanently. Until then, a temporary add-on lasts until Firefox restarts.',
  'inst.xpi': 'Download .xpi',
  'inst.fzip': 'Firefox .zip',
  'store.chrome': 'Add to Chrome',
  'store.chromeEdge': 'Add to Chrome & Edge',
  'store.edge': 'Get it on Edge Add-ons',
  'store.addEdge': 'Add to Edge',
  'store.firefox': 'Get it on Firefox Add-ons',
  't1.h': 'Nothing leaves your device',
  't1.p': 'No account, no analytics, no tracking.',
  't2.h': 'Free, no account',
  't2.p': 'Nothing is uploaded. Your data stays in the browser.',
  't3.h': 'Never locks your browser',
  't3.p': 'The grass is a nudge. You can always click through.',
  'how.h': 'How it works',
  'how.1':
    '<b>The grass grows as you doomscroll</b> by default. Switch to screen time if you prefer it to grow while the browser is open, or pause it. A small readout on the toolbox shows how far you have scrolled today (it resets at midnight).',
  'how.2': '<b>Open the tiny toolbox</b> at the bottom-left: snip with the scissors or yank patches by hand.',
  'how.3':
    '<b>Real breaks earn eggs.</b> Place an egg in the meadow and watch it hatch into a wandering pixel animal.',
  'foot.priv': 'Privacy: everything stays in your browser',
};
type Key = keyof typeof en;
const th: Record<Key, string> = {
  'hero.h1a': 'พักสักหน่อย',
  'hero.h1b': 'ไปสัมผัสหญ้ากัน',
  'hero.lead':
    'ทุ่งหญ้า เฟิร์น และดอกไม้ป่านานาชนิดที่งอกขณะคุณเลื่อนเพจไม่หยุด พร้อมฟักสัตว์ตัวจิ๋ว คอยเตือนเบาๆ ให้ออกไปสัมผัสหญ้าจริง',
  'hero.chrome': 'Chrome และ Edge (.zip)',
  'hero.firefox': 'Firefox (.zip)',
  'hero.ver':
    'Chrome Web Store สำหรับ Chrome และ Edge · ไฟล์ zip สำหรับ Firefox จาก GitHub Releases · ใช้งานออฟไลน์ได้',
  'hero.scroll': 'เลื่อนลงเพื่อติดตั้ง',
  'inst.h': 'ติดตั้งใน 3 นาที',
  'inst.p':
    'ติดตั้งจาก Chrome Web Store ได้ทั้งบน Chrome และ Edge หรือดาวน์โหลดไฟล์ zip สำหรับ Firefox จาก GitHub Releases',
  'inst.c1': 'เปิดหน้ารายการใน Chrome Web Store',
  'inst.c2': 'คลิก <b>เพิ่มลงใน Chrome</b> แล้วคลิก <b>เพิ่มส่วนขยาย</b>',
  'inst.c3': 'ปักหมุดไอคอนหญ้าไว้ที่แถบเครื่องมือ',
  'inst.cnote':
    'อยากติดตั้งจากไฟล์เอง? ดาวน์โหลดและแตกไฟล์ <code>touchthegrass-chrome.zip</code> เปิด <code>chrome://extensions</code> เปิด <b>โหมดนักพัฒนาซอฟต์แวร์</b> แล้วคลิก <b>โหลดส่วนขยายที่คลายการบีบอัด</b>',
  'inst.e1': 'เปิดหน้ารายการใน Chrome Web Store ด้วย Edge',
  'inst.e2':
    'คลิก <b>รับ</b> (หรือ <b>รับส่วนขยาย</b>) ถ้า Edge ถามว่าจะอนุญาตส่วนขยายจากร้านค้าอื่นหรือไม่ ให้คลิก <b>อนุญาต</b>',
  'inst.e3': 'คลิก <b>เพิ่มส่วนขยาย</b> แล้วปักหมุดไอคอนหญ้าไว้ที่แถบเครื่องมือ',
  'inst.enote':
    'อยากติดตั้งจากไฟล์เอง? ดาวน์โหลดและแตกไฟล์ <code>touchthegrass-chrome.zip</code> เปิด <code>edge://extensions</code> เปิด <b>โหมดนักพัฒนา</b> แล้วคลิก <b>โหลดที่คลายการบีบอัด</b>',
  'inst.f1': 'ดาวน์โหลด <code>touchthegrass-firefox.zip</code> จาก GitHub Release ล่าสุด',
  'inst.f2':
    'เปิด <code>about:debugging#/runtime/this-firefox</code> → <b>Load Temporary Add-on</b> แล้วเลือกไฟล์ในโฟลเดอร์ที่แตกไว้ (ใช้ได้จนกว่าจะปิดเบราว์เซอร์)',
  'inst.f3': 'ปักหมุดไอคอนหญ้าไว้ที่แถบเครื่องมือ',
  'inst.fnote': 'เมื่อลงใน Firefox Add-ons แล้ว จะติดตั้งถาวรได้ จนกว่าจะถึงตอนนั้น ส่วนขยายชั่วคราวใช้ได้จนกว่าจะปิด Firefox',
  'inst.xpi': 'ดาวน์โหลด .xpi',
  'inst.fzip': 'Firefox .zip',
  'store.chrome': 'เพิ่มลงใน Chrome',
  'store.chromeEdge': 'เพิ่มลงใน Chrome และ Edge',
  'store.edge': 'ติดตั้งจาก Edge Add-ons',
  'store.addEdge': 'เพิ่มลงใน Edge',
  'store.firefox': 'ติดตั้งจาก Firefox Add-ons',
  't1.h': 'ไม่มีข้อมูลออกจากอุปกรณ์ของคุณ',
  't1.p': 'ไม่มีบัญชี ไม่มีการวิเคราะห์ ไม่มีการติดตาม',
  't2.h': 'ฟรี ไม่มีบัญชี',
  't2.p': 'ไม่มีข้อมูลถูกอัปโหลด ทุกอย่างอยู่ในเบราว์เซอร์ของคุณ',
  't3.h': 'ไม่ล็อกเบราว์เซอร์',
  't3.p': 'หญ้าเป็นแค่การเตือนเบา ๆ คุณคลิกทะลุได้เสมอ',
  'how.h': 'ใช้งานอย่างไร',
  'how.1':
    '<b>หญ้างอกตามการเลื่อนเพจ</b>เป็นค่าเริ่มต้น สลับเป็นเวลาหน้าจอถ้าอยากให้โตตอนเปิดเบราว์เซอร์ หรือหยุดการเติบโตได้ กล่องเครื่องมือมีตัวนับระยะที่เลื่อนวันนี้ (รีเซ็ตตอนเที่ยงคืน)',
  'how.2': '<b>เปิดกล่องเครื่องมือเล็ก ๆ</b> ที่มุมล่างซ้าย: ตัดด้วยกรรไกร หรือถอนเป็นหย่อมด้วยมือ',
  'how.3': '<b>พักจริงได้ไข่สัตว์</b> วางไข่ลงในทุ่งหญ้า แล้วดูมันฟักเป็นสัตว์พิกเซลเดินเล่น',
  'foot.priv': 'ความเป็นส่วนตัว: ทุกอย่างอยู่ในเบราว์เซอร์ของคุณ',
};
export const SITE: Record<Locale, Record<string, string>> = {
  en: { ...MESSAGES.en, ...en },
  th: { ...MESSAGES.th, ...th },
};
export const s = (key: Key | keyof (typeof MESSAGES)['en']) => SITE.en[key];
