// =============================================
//  QR MAKER — Main Application JavaScript
// =============================================

// State
let currentTab = 'text';
let currentQRContent = '';
let qrHistory = JSON.parse(localStorage.getItem('qr_history') || '[]');
let isCustomOpen = false;

// =============================================
//  DOM REFERENCES
// =============================================
const btnGenerate = document.getElementById('btn-generate');
const inputText   = document.getElementById('input-text');
const charCount   = document.getElementById('char-count');
const qrDisplay   = document.getElementById('qr-display');
const outputPlaceholder = document.getElementById('output-placeholder');
const outputResult = document.getElementById('output-result');
const qrMeta      = document.getElementById('qr-meta');
const btnDownloadPng = document.getElementById('btn-download-png');
const btnDownloadSvg = document.getElementById('btn-download-svg');
const btnCopy     = document.getElementById('btn-copy');
const qrSize      = document.getElementById('qr-size');
const sizeValue   = document.getElementById('size-value');
const errorLevel  = document.getElementById('error-level');
const qrColorDark = document.getElementById('qr-color-dark');
const qrColorLight = document.getElementById('qr-color-light');
const togglePass  = document.getElementById('toggle-pass');
const wifiPass    = document.getElementById('wifi-pass');
const toggleCustom = document.getElementById('toggle-custom');
const customOptions = document.getElementById('custom-options');
const customArrow = document.getElementById('custom-arrow');
const toast       = document.getElementById('toast');
const historySection = document.getElementById('history-section');
const historyList = document.getElementById('history-list');
const btnClearHistory = document.getElementById('btn-clear-history');

// =============================================
//  TAB SWITCHING
// =============================================
document.querySelectorAll('.nav-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    switchTab(tab);
  });
});

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.nav-pill').forEach(p => p.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');
}

// =============================================
//  CHAR COUNT
// =============================================
inputText.addEventListener('input', () => {
  charCount.textContent = inputText.value.length;
});

// =============================================
//  RANGE SLIDER
// =============================================
qrSize.addEventListener('input', () => {
  sizeValue.textContent = `${qrSize.value}px`;
});

// =============================================
//  PASSWORD TOGGLE
// =============================================
togglePass.addEventListener('click', () => {
  const isPass = wifiPass.type === 'password';
  wifiPass.type = isPass ? 'text' : 'password';
  const eyeIcon = document.getElementById('eye-icon');
  eyeIcon.innerHTML = isPass
    ? `<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>`
    : `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>`;
});

// =============================================
//  CUSTOMIZATION TOGGLE
// =============================================
toggleCustom.addEventListener('click', () => {
  isCustomOpen = !isCustomOpen;
  customOptions.classList.toggle('visible', isCustomOpen);
  customArrow.classList.toggle('open', isCustomOpen);
});

// =============================================
//  BUILD QR CONTENT
// =============================================
function buildQRContent() {
  if (currentTab === 'text') {
    const text = inputText.value.trim();
    if (!text) return null;
    return { content: text, label: text };
  }

  if (currentTab === 'wifi') {
    const ssid = document.getElementById('wifi-ssid').value.trim();
    const pass = document.getElementById('wifi-pass').value;
    const sec  = document.getElementById('wifi-security').value;
    if (!ssid) return null;
    const escapedSsid = ssid.replace(/[\\;,"]/g, ch => '\\' + ch);
    const escapedPass = pass.replace(/[\\;,"]/g, ch => '\\' + ch);
    const content = `WIFI:T:${sec};S:${escapedSsid};P:${escapedPass};;`;
    return { content, label: `WiFi: ${ssid}` };
  }

  if (currentTab === 'contact') {
    const name  = document.getElementById('contact-name').value.trim();
    const phone = document.getElementById('contact-phone').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const org   = document.getElementById('contact-org').value.trim();
    const url   = document.getElementById('contact-url').value.trim();
    if (!name && !phone && !email) return null;
    const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
    if (name)  lines.push(`FN:${name}`);
    if (phone) lines.push(`TEL:${phone}`);
    if (email) lines.push(`EMAIL:${email}`);
    if (org)   lines.push(`ORG:${org}`);
    if (url)   lines.push(`URL:${url}`);
    lines.push('END:VCARD');
    return { content: lines.join('\n'), label: name || email || phone };
  }

  return null;
}

// =============================================
//  GENERATE QR CODE
// =============================================
btnGenerate.addEventListener('click', generateQR);

function generateQR() {
  const data = buildQRContent();
  if (!data) {
    showToast('⚠️ Mohon isi konten terlebih dahulu', 'error');
    return;
  }

  // Show loading
  btnGenerate.innerHTML = `<div class="loading-spinner"></div> Membuat QR Code...`;
  btnGenerate.disabled = true;

  setTimeout(() => {
    try {
      const size = parseInt(qrSize.value);
      const corrLevel = QRCode.CorrectLevel[errorLevel.value] ?? QRCode.CorrectLevel.M;

      // Clear previous
      qrDisplay.innerHTML = '';

      new QRCode(qrDisplay, {
        text: data.content,
        width: Math.min(size, 320),
        height: Math.min(size, 320),
        colorDark: qrColorDark.value,
        colorLight: qrColorLight.value,
        correctLevel: corrLevel,
      });

      currentQRContent = data.content;

      // Show output
      outputPlaceholder.style.display = 'none';
      outputResult.style.display = 'flex';

      // Set meta text
      const preview = data.label.length > 80 ? data.label.slice(0, 80) + '…' : data.label;
      qrMeta.textContent = preview;

      // Add to history
      addToHistory(data);

      showToast('✅ QR Code berhasil dibuat!', 'success');
    } catch (err) {
      console.error(err);
      showToast('❌ Gagal membuat QR Code. Coba lagi.', 'error');
    } finally {
      btnGenerate.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
        </svg>
        Generate QR Code`;
      btnGenerate.disabled = false;
    }
  }, 300);
}

// =============================================
//  DOWNLOAD PNG
// =============================================
btnDownloadPng.addEventListener('click', () => {
  const canvas = qrDisplay.querySelector('canvas');
  if (!canvas) {
    showToast('⚠️ Buat QR Code terlebih dahulu', 'error');
    return;
  }
  const link = document.createElement('a');
  link.download = `qrcode-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('📥 PNG berhasil diunduh!', 'success');
});

// =============================================
//  DOWNLOAD SVG
// =============================================
btnDownloadSvg.addEventListener('click', () => {
  if (!currentQRContent) {
    showToast('⚠️ Buat QR Code terlebih dahulu', 'error');
    return;
  }
  const canvas = qrDisplay.querySelector('canvas');
  if (!canvas) return;

  const size = canvas.width;
  const imgData = canvas.toDataURL('image/png');
  const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <title>QR Code</title>
  <image width="${size}" height="${size}" xlink:href="${imgData}"/>
</svg>`;

  const blob = new Blob([svgContent], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `qrcode-${Date.now()}.svg`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
  showToast('📄 SVG berhasil diunduh!', 'success');
});

// =============================================
//  COPY IMAGE
// =============================================
btnCopy.addEventListener('click', async () => {
  const canvas = qrDisplay.querySelector('canvas');
  if (!canvas) {
    showToast('⚠️ Buat QR Code terlebih dahulu', 'error');
    return;
  }
  try {
    canvas.toBlob(async blob => {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      showToast('📋 Gambar berhasil disalin ke clipboard!', 'success');
    });
  } catch {
    showToast('⚠️ Browser tidak mendukung salin gambar', 'error');
  }
});

// =============================================
//  HISTORY
// =============================================
function addToHistory(data) {
  const canvas = qrDisplay.querySelector('canvas');
  const thumb = canvas ? canvas.toDataURL('image/png') : '';

  const entry = {
    id: Date.now(),
    content: data.content,
    label: data.label,
    thumb,
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  };

  qrHistory.unshift(entry);
  if (qrHistory.length > 8) qrHistory.pop();
  localStorage.setItem('qr_history', JSON.stringify(qrHistory));
  renderHistory();
}

function renderHistory() {
  if (qrHistory.length === 0) {
    historySection.style.display = 'none';
    return;
  }
  historySection.style.display = 'block';
  historyList.innerHTML = qrHistory.map(entry => `
    <div class="history-item" data-id="${entry.id}" title="${escapeHtml(entry.content)}">
      <div class="history-thumb">
        ${entry.thumb ? `<img src="${entry.thumb}" alt="QR" />` : '🔲'}
      </div>
      <div class="history-info">
        <div class="history-content">${escapeHtml(entry.label)}</div>
        <div class="history-time">${entry.time}</div>
      </div>
    </div>
  `).join('');

  // Click to restore
  historyList.querySelectorAll('.history-item').forEach(item => {
    item.addEventListener('click', () => {
      const id = parseInt(item.dataset.id);
      const entry = qrHistory.find(e => e.id === id);
      if (!entry) return;

      // Set to text tab
      switchTab('text');
      inputText.value = entry.content;
      charCount.textContent = entry.content.length;
      generateQR();
    });
  });
}

btnClearHistory.addEventListener('click', () => {
  qrHistory = [];
  localStorage.removeItem('qr_history');
  renderHistory();
  showToast('🗑️ Riwayat dihapus', 'success');
});

// =============================================
//  TOAST
// =============================================
let toastTimer;
function showToast(message, type = 'success') {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// =============================================
//  UTILS
// =============================================
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// =============================================
//  KEYBOARD SHORTCUT: Enter to generate
// =============================================
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    generateQR();
  }
});

// =============================================
//  INIT
// =============================================
(function init() {
  sizeValue.textContent = `${qrSize.value}px`;
  renderHistory();
})();
