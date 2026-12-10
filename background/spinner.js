// Animated loading spinner drawn over the toolbar icon while a fill is running.

const SIZES = [16, 32];
const FRAME_MS = 90;
const bitmaps = {};
const running = new Map(); // tabId -> interval id

async function loadBitmaps() {
  for (const size of SIZES) {
    if (bitmaps[size]) continue;
    const res = await fetch(chrome.runtime.getURL('icons/icon' + size + '.png'));
    bitmaps[size] = await createImageBitmap(await res.blob());
  }
}

function drawFrame(size, angle) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  // Dimmed icon underneath.
  ctx.globalAlpha = 0.45;
  ctx.drawImage(bitmaps[size], 0, 0, size, size);
  ctx.globalAlpha = 1;
  // Track + rotating arc.
  const c = size / 2;
  const r = size * 0.36;
  ctx.lineWidth = Math.max(2, size * 0.14);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(79, 70, 229, 0.25)';
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#4f46e5';
  ctx.beginPath();
  ctx.arc(c, c, r, angle, angle + Math.PI * 1.3);
  ctx.stroke();
  return ctx.getImageData(0, 0, size, size);
}

export async function startSpinner(tabId) {
  stopSpinner(tabId, false);
  try {
    await loadBitmaps();
  } catch {
    // Fall back to a badge if the icon can't be drawn.
    chrome.action.setBadgeText({ tabId, text: '…' }).catch(() => {});
    return;
  }
  let angle = 0;
  const tick = () => {
    angle = (angle + Math.PI / 6) % (Math.PI * 2);
    const imageData = {};
    for (const size of SIZES) imageData[size] = drawFrame(size, angle);
    chrome.action.setIcon({ tabId, imageData }).catch(() => stopSpinner(tabId, false));
  };
  tick();
  running.set(tabId, setInterval(tick, FRAME_MS));
}

export function stopSpinner(tabId, restore = true) {
  const id = running.get(tabId);
  if (id) clearInterval(id);
  running.delete(tabId);
  if (restore) {
    chrome.action
      .setIcon({ tabId, path: { 16: '/icons/icon16.png', 32: '/icons/icon32.png', 48: '/icons/icon48.png', 128: '/icons/icon128.png' } })
      .catch(() => {});
  }
}
