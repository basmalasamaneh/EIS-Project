'use strict';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const PUBLIC_BACKEND_URL = (process.env.PUBLIC_BACKEND_URL || 'http://localhost:4000').replace(/\/$/, '');

/**
 * Escape HTML special characters for Telegram HTML parse mode.
 */
function escapeHtml(text) {
  if (text == null) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Build a full video URL using PUBLIC_BACKEND_URL if the url is relative.
 */
function buildVideoUrl(videoUrl) {
  if (!videoUrl) return null;
  if (videoUrl.startsWith('http://') || videoUrl.startsWith('https://')) return videoUrl;
  return `${PUBLIC_BACKEND_URL}${videoUrl.startsWith('/') ? '' : '/'}${videoUrl}`;
}

/**
 * Send a raw HTML message to Telegram.
 * Returns { sent: true } on success, { sent: false, reason } on failure.
 */
async function sendTelegramMessage(htmlMessage) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.warn('[Telegram] Notification skipped: missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
    return { sent: false, reason: 'missing_config' };
  }

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: htmlMessage,
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      console.error('[Telegram] API error:', data);
      return { sent: false, reason: 'telegram_api_error', detail: data.description };
    }

    console.log('[Telegram] Notification sent successfully.');
    return { sent: true };
  } catch (error) {
    console.error('[Telegram] Send failed:', error.message);
    return { sent: false, reason: 'telegram_api_error', detail: error.message };
  }
}

/**
 * Build and send a bilingual (Arabic + English) dispatch assignment notification.
 *
 * @param {object} payload
 * @param {string} payload.dispatchId   - e.g. "DSP-0007"
 * @param {string} payload.unitId       - e.g. "AMB-01"
 * @param {string} payload.unitType     - e.g. "Ambulance"
 * @param {string} payload.severity     - e.g. "Critical"
 * @param {string} payload.locationName - address / location string
 * @param {string} payload.description  - incident description
 * @param {string} payload.videoUrl     - relative or absolute video URL
 * @param {string} payload.plateNumber
 * @param {string} payload.driverName
 * @param {string} payload.driverPhone
 * @param {string} payload.bloodType
 * @param {string} payload.chronicDiseases
 * @param {string} payload.drugAllergies
 * @param {string} payload.emergencyContactName
 * @param {string} payload.emergencyContactPhone
 * @param {string} payload.assignedAt   - ISO date string
 */
async function sendDispatchAssignmentNotification(payload) {
  const {
    dispatchId,
    unitId,
    unitType,
    severity,
    locationName,
    description,
    videoUrl,
    plateNumber,
    driverName,
    driverPhone,
    bloodType,
    chronicDiseases,
    drugAllergies,
    emergencyContactName,
    emergencyContactPhone,
    assignedAt,
  } = payload;

  const na = 'Not available';
  const naAr = 'غير متوفر';

  const timeStr = assignedAt
    ? new Date(assignedAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
    : na;

  const fullVideoUrl = buildVideoUrl(videoUrl);

  // ── English block ──────────────────────────────────────────────────────────
  let enMsg =
    `🚨 <b>EIS Dispatch Update</b>\n\n` +
    `<b>Status:</b> EN ROUTE\n` +
    `<b>Dispatch ID:</b> #${escapeHtml(dispatchId)}\n` +
    `<b>Assigned Unit:</b> ${escapeHtml(unitId)} · ${escapeHtml(unitType)}\n` +
    `<b>Severity:</b> ${escapeHtml(severity || na)}\n\n` +
    `📍 <b>Location:</b>\n${escapeHtml(locationName || na)}\n\n` +
    `📝 <b>Incident:</b>\n${escapeHtml(description || na)}\n`;

  if (fullVideoUrl) {
    enMsg += `\n🎥 <b>Video:</b>\n${escapeHtml(fullVideoUrl)}\n`;
  }

  enMsg +=
    `\n🚗 <b>Vehicle / Plate:</b>\n${escapeHtml(plateNumber || na)}\n\n` +
    `👤 <b>Driver:</b>\n${escapeHtml(driverName || na)}\n${escapeHtml(driverPhone || na)}\n\n` +
    `🩸 <b>Medical:</b>\n` +
    `Blood Type: ${escapeHtml(bloodType || na)}\n` +
    `Chronic Diseases: ${escapeHtml(chronicDiseases || na)}\n` +
    `Allergies: ${escapeHtml(drugAllergies || na)}\n\n` +
    `📞 <b>Emergency Contact:</b>\n${escapeHtml(emergencyContactName || na)}\n${escapeHtml(emergencyContactPhone || na)}\n\n` +
    `⏱️ <b>Assigned At:</b>\n${timeStr}`;

  // ── Arabic block ───────────────────────────────────────────────────────────
  let arMsg =
    `\n\n${'─'.repeat(30)}\n\n` +
    `🚨 <b>تحديث إرسال وحدة طوارئ - EIS</b>\n\n` +
    `<b>الحالة:</b> في الطريق\n` +
    `<b>رقم البلاغ:</b> #${escapeHtml(dispatchId)}\n` +
    `<b>الوحدة المرسلة:</b> ${escapeHtml(unitId)} · ${escapeHtml(unitType)}\n` +
    `<b>الخطورة:</b> ${escapeHtml(severity || naAr)}\n\n` +
    `📍 <b>الموقع:</b>\n${escapeHtml(locationName || naAr)}\n\n` +
    `📝 <b>وصف الحادث:</b>\n${escapeHtml(description || naAr)}\n`;

  if (fullVideoUrl) {
    arMsg += `\n🎥 <b>فيديو الحادث:</b>\n${escapeHtml(fullVideoUrl)}\n`;
  }

  arMsg +=
    `\n🚗 <b>رقم اللوحة:</b>\n${escapeHtml(plateNumber || naAr)}\n\n` +
    `👤 <b>السائق:</b>\n${escapeHtml(driverName || naAr)}\n${escapeHtml(driverPhone || naAr)}\n\n` +
    `🩸 <b>المعلومات الطبية:</b>\n` +
    `فصيلة الدم: ${escapeHtml(bloodType || naAr)}\n` +
    `الأمراض المزمنة: ${escapeHtml(chronicDiseases || naAr)}\n` +
    `الحساسية: ${escapeHtml(drugAllergies || naAr)}\n\n` +
    `📞 <b>جهة اتصال الطوارئ:</b>\n${escapeHtml(emergencyContactName || naAr)}\n${escapeHtml(emergencyContactPhone || naAr)}\n\n` +
    `⏱️ <b>وقت الإرسال:</b>\n${timeStr}`;

  const fullMessage = enMsg + arMsg;
  return sendTelegramMessage(fullMessage);
}

module.exports = { sendTelegramMessage, sendDispatchAssignmentNotification };
