/* Lock screen: asks for the password, decrypts the study data on this device and starts the app. */
(function () {
'use strict';
window.MathJax = {
  tex: { inlineMath: [['\\(', '\\)']], displayMath: [['\\[', '\\]']] },
  svg: { fontCache: 'global' }, startup: { typeset: false }
};
const META = { salt: 'dBO1aaG/jh/oJK6xsHssoQ==', iter: 1000000 };
const $ = id => document.getElementById(id);
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// The key is stored as non-exportable: the browser can use it, but it cannot be read out.
function idb(mode, fn) {
  return new Promise((ok, no) => {
    const o = indexedDB.open('mathstat-keys', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('k');
    o.onerror = () => no(o.error);
    o.onsuccess = () => { const db = o.result, tx = db.transaction('k', mode), rq = fn(tx.objectStore('k')); tx.oncomplete = () => { db.close(); ok(rq.result); }; tx.onerror = () => { db.close(); no(tx.error); }; };
  });
}
async function deriveKey(pw) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.trim()), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(META.salt), iterations: META.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}
async function open(key, path) {
  let buf;
  try { const r = await fetch(path); if (!r.ok) throw 0; buf = new Uint8Array(await r.arrayBuffer()); } catch (e) { throw new Error('offline'); }
  try { return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12), additionalData: new TextEncoder().encode(path) }, key, buf.slice(12)); } catch (e) { throw new Error('password'); }
}
async function load(key) {
  const plain = await open(key, 'data.bin');
  const data = JSON.parse(await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  data.open = path => open(key, path);
  data.lock = async () => { try { await idb('readwrite', s => s.delete('key')); } catch (e) {} location.hash = ''; location.reload(); };
  return data;
}
function start(data) {
  $('lock').hidden = true; $('app').hidden = false;
  window.startMathStat(data); installHint();
}
function showLock(msg) { $('app').hidden = true; $('lock').hidden = false; $('lockMsg').textContent = msg || ''; }
const OFF = 'The study data could not be loaded. Check your connection and try again.';
async function boot() {
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then(r => r.active && r.active.postMessage('ensure')).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) $('update').hidden = false; });
  }
  if (!window.crypto || !crypto.subtle || typeof DecompressionStream === 'undefined') return showLock('This browser is too old for the app. Update your phone to iOS 16.4 or later, or use a current version of Chrome.');
  let key = null;
  try { key = await idb('readonly', s => s.get('key')); } catch (e) {}
  if (!key) return showLock();
  let data;
  try { data = await load(key); } catch (e) { return showLock(e.message === 'offline' ? OFF : 'The password has changed. Enter the new one.'); }
  start(data);
}
$('updateBtn').addEventListener('click', () => location.reload());
$('show').addEventListener('change', e => { $('pw').type = e.target.checked ? 'text' : 'password'; });
$('lockForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('unlock'), msg = $('lockMsg'); btn.disabled = true; msg.textContent = 'Unlocking…';
  let data = null;
  try {
    const key = await deriveKey($('pw').value); data = await load(key);
    if ($('remember').checked) { try { await idb('readwrite', s => s.put(key, 'key')); } catch (err) {} }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    $('pw').value = ''; msg.textContent = '';
  } catch (err) {
    msg.textContent = err.message === 'password' ? 'That password did not work. Capital letters matter.' : err.message === 'offline' ? OFF : 'The app could not open. Close it and try again.';
  }
  btn.disabled = false;
  if (data) start(data);
});
function installHint() {
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let dismissed = false; try { dismissed = localStorage.getItem('mathstat-install-dismissed') === '1'; } catch (e) {}
  const sheet = $('installSheet');
  if (ios && !standalone && !dismissed) setTimeout(() => { sheet.hidden = false; }, 1200);
  $('installLater').addEventListener('click', () => { sheet.hidden = true; try { localStorage.setItem('mathstat-install-dismissed', '1'); } catch (e) {} });
}
function net() {
  let p = $('offPill');
  if (!navigator.onLine) { if (!p) { p = document.createElement('div'); p.id = 'offPill'; p.className = 'offline-pill'; p.textContent = 'Offline: everything works except videos'; document.body.appendChild(p); setTimeout(() => p.remove(), 4000); } }
  else if (p) p.remove();
}
addEventListener('online', net); addEventListener('offline', net); net();
addEventListener('hashchange', () => { const v = $('view'); v.style.animation = 'none'; void v.offsetWidth; v.style.animation = ''; });
addEventListener('DOMContentLoaded', boot);
})();
