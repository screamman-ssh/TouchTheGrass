import { MESSAGES, type Locale } from '@ttg/core';

/** Landing-page copy. App strings (nav, stats, settings) come from @ttg/core MESSAGES. */
const en = {
  'hero.h1a': 'Take a break.',
  'hero.h1b': 'Touch the grass.',
  'hero.lead':
    'Grass that grows while you doomscroll, so you know when to go touch the real thing. Mow it, pull it, plant flowers.',
  'hero.chrome': 'Chrome &amp; Edge (.zip)',
  'hero.firefox': 'Firefox (.zip)',
  'hero.ver': 'sideload from GitHub Releases · Edge and Firefox stores coming · works offline',
  'hero.scroll': 'Scroll to download',
  'inst.h': 'Install in 3 minutes',
  'inst.p': 'Sideload a zip from GitHub Releases, or install from a store when a badge appears below.',
  'inst.c1': 'Download and unzip <code>touchthegrass-chrome.zip</code>.',
  'inst.c2': 'Open <code>chrome://extensions</code> and switch on <b>Developer mode</b>.',
  'inst.c3': 'Click <b>Load unpacked</b> and choose the unzipped folder.',
  'inst.e1': 'Download and unzip <code>touchthegrass-chrome.zip</code> (same file).',
  'inst.e2': 'Open <code>edge://extensions</code> and switch on <b>Developer mode</b>.',
  'inst.e3': 'Click <b>Load unpacked</b> and choose the unzipped folder.',
  'inst.f1': 'Download <code>touchthegrass-firefox.zip</code> from the latest GitHub Release.',
  'inst.f2':
    'Open <code>about:debugging#/runtime/this-firefox</code> → <b>Load Temporary Add-on</b> and pick a file from the unzipped folder (until restart).',
  'inst.f3': 'Pin the grass icon to your toolbar.',
  'inst.fnote':
    'A signed listing on Firefox Add-ons will install permanently. Until then, a temporary add-on lasts until Firefox restarts.',
  'inst.zip': 'Download .zip',
  'inst.xpi': 'Download .xpi',
  'inst.fzip': 'Firefox .zip',
  'store.edge': 'Get it on Edge Add-ons',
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
  'how.2':
    '<b>Open the tiny toolbox</b> at the bottom-left: snip with the scissors, yank with the hand, water with the can.',
  'how.3':
    '<b>Real breaks earn seeds.</b> Pick a flower, plant it on the dirt line, and water it once a day.',
  'foot.priv': 'Privacy: everything stays in your browser',
};
type Key = keyof typeof en;
const th: Record<Key, string> = {
  'hero.h1a': 'พักสักหน่อย',
  'hero.h1b': 'ไปสัมผัสหญ้ากัน',
  'hero.lead': 'หญ้าที่งอกตอนคุณเลื่อนเพจไม่หยุด ให้รู้ว่าถึงเวลาออกไปสัมผัสหญ้าจริงแล้ว ตัด ถอน ปลูกดอกได้',
  'hero.chrome': 'Chrome และ Edge (.zip)',
  'hero.firefox': 'Firefox (.zip)',
  'hero.ver': 'ติดตั้งจาก GitHub Releases · สโตร์ Edge และ Firefox กำลังจะมา · ใช้งานออฟไลน์ได้',
  'hero.scroll': 'เลื่อนลงเพื่อดาวน์โหลด',
  'inst.h': 'ติดตั้งใน 3 นาที',
  'inst.p': 'ติดตั้งจากไฟล์ zip บน GitHub Releases หรือจากสโตร์เมื่อมีป้ายด้านล่าง',
  'inst.c1': 'ดาวน์โหลดและแตกไฟล์ <code>touchthegrass-chrome.zip</code>',
  'inst.c2': 'เปิด <code>chrome://extensions</code> แล้วเปิด <b>โหมดนักพัฒนาซอฟต์แวร์</b>',
  'inst.c3': 'คลิก <b>โหลดส่วนขยายที่คลายการบีบอัด</b> แล้วเลือกโฟลเดอร์ที่แตกไว้',
  'inst.e1': 'ดาวน์โหลดและแตกไฟล์ <code>touchthegrass-chrome.zip</code> (ไฟล์เดียวกัน)',
  'inst.e2': 'เปิด <code>edge://extensions</code> แล้วเปิด <b>โหมดนักพัฒนา</b>',
  'inst.e3': 'คลิก <b>โหลดที่คลายการบีบอัด</b> แล้วเลือกโฟลเดอร์ที่แตกไว้',
  'inst.f1': 'ดาวน์โหลด <code>touchthegrass-firefox.zip</code> จาก GitHub Release ล่าสุด',
  'inst.f2':
    'เปิด <code>about:debugging#/runtime/this-firefox</code> → <b>Load Temporary Add-on</b> แล้วเลือกไฟล์ในโฟลเดอร์ที่แตกไว้ (ใช้ได้จนกว่าจะปิดเบราว์เซอร์)',
  'inst.f3': 'ปักหมุดไอคอนหญ้าไว้ที่แถบเครื่องมือ',
  'inst.fnote': 'เมื่อลงใน Firefox Add-ons แล้ว จะติดตั้งถาวรได้ จนกว่าจะถึงตอนนั้น ส่วนขยายชั่วคราวใช้ได้จนกว่าจะปิด Firefox',
  'inst.zip': 'ดาวน์โหลด .zip',
  'inst.xpi': 'ดาวน์โหลด .xpi',
  'inst.fzip': 'Firefox .zip',
  'store.edge': 'ติดตั้งจาก Edge Add-ons',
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
  'how.2': '<b>เปิดกล่องเครื่องมือเล็ก ๆ</b> ที่มุมล่างซ้าย: ตัดด้วยกรรไกร ถอนด้วยมือ รดน้ำด้วยบัวรดน้ำ',
  'how.3': '<b>พักจริงได้เมล็ด</b> เลือกดอกไม้ ปลูกบนแนวดิน แล้วรดน้ำวันละครั้ง',
  'foot.priv': 'ความเป็นส่วนตัว: ทุกอย่างอยู่ในเบราว์เซอร์ของคุณ',
};
export const SITE: Record<Locale, Record<string, string>> = {
  en: { ...MESSAGES.en, ...en },
  th: { ...MESSAGES.th, ...th },
};
export const s = (key: Key | keyof (typeof MESSAGES)['en']) => SITE.en[key];
