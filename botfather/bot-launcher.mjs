/**
 * Optional zero-dependency Node.js 22+ launcher bot for Mahder (ማህደር).
 * Responds to /start and /alerts with a bilingual message and native Telegram web_app button.
 *
 * Usage:
 *   BOT_TOKEN="..." MINIAPP_URL="https://your-https-url/" node botfather/bot-launcher.mjs
 */

const BOT_TOKEN = process.env.BOT_TOKEN;
const MINIAPP_URL = (process.env.MINIAPP_URL || '').replace(/\/+$/, '') + '/';

if (!BOT_TOKEN || !process.env.MINIAPP_URL) {
  console.error('Missing BOT_TOKEN or MINIAPP_URL environment variables.');
  process.exit(1);
}

const API_BASE = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function tg(method, body) {
  const res = await fetch(`${API_BASE}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Telegram API ${method} failed (${res.status}): ${text}`);
  }
  return res.json();
}

function buildStartMessage(chatId, firstName = '') {
  const hello = firstName ? `ሰላም ${firstName}! / Selam ${firstName}!` : 'ሰላም! / Selam!';
  const text = [
    hello,
    '',
    'ማህደር (Mahder) — በራስዎ ስልክ ብቻ የተመሠጠረ (AES-256-GCM) የግል ሰነድ ማስቀመጫ።',
    'Mahder is an independent, private encrypted folder for your everyday papers, dual Ethiopian/Gregorian dates, and bill/expiry alerts.',
    '',
    'ከየትኛውም የመንግሥት መሥሪያ ቤት ጋር ግንኙነት የለውም። (No government affiliation.)',
  ].join('\n');

  return {
    chat_id: chatId,
    text,
    reply_markup: {
      inline_keyboard: [
        [{ text: 'ማህደርን ክፈት · Open Mahder', web_app: { url: MINIAPP_URL } }],
        [{ text: 'ማንቂያዎች · Alerts', web_app: { url: `${MINIAPP_URL}?startapp=alerts` } }],
      ],
    },
  };
}

let offset = 0;
console.log('Mahder launcher bot listening (long polling)...');

while (true) {
  try {
    const data = await tg('getUpdates', { offset, timeout: 30 });
    for (const update of data.result || []) {
      offset = update.update_id + 1;
      const msg = update.message;
      if (!msg?.chat?.id || !msg.text) continue;
      if (msg.text.startsWith('/start') || msg.text.startsWith('/open') || msg.text.startsWith('/alerts')) {
        await tg('sendMessage', buildStartMessage(msg.chat.id, msg.from?.first_name));
      }
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    await new Promise((r) => setTimeout(r, 3000));
  }
}
