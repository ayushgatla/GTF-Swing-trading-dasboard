const fs = require('fs');

const testSymbols = [
  'BSE:RELIANCE',
  'BSE:500325',
  'RELIANCE',
  'NASDAQ:AAPL'
];

async function run() {
  for (const sym of testSymbols) {
    console.log('\n--- Testing symbol:', sym, '---');
    const html = `<!DOCTYPE html>
<html><body style="margin:0;background:#000;">
<div style="width:100vw;height:100vh;">
  <div class="tradingview-widget-container" style="height:100%;width:100%">
    <div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>
    <script type="text/javascript" src="https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js">
    {
      "autosize": true,
      "symbol": "${sym}",
      "interval": "D",
      "timezone": "Asia/Kolkata",
      "theme": "dark",
      "style": "1",
      "locale": "en",
      "enable_publishing": false,
      "backgroundColor": "rgba(0, 0, 0, 1)",
      "gridColor": "rgba(26, 26, 26, 1)",
      "hide_top_toolbar": false,
      "hide_legend": false,
      "save_image": true,
      "calendar": false,
      "hide_volume": false,
      "support_host": "https://www.tradingview.com"
    }
    <\/script>
  </div>
</div>
</body></html>`;

    fs.writeFileSync('dist/test_sym.html', html);

    // List tabs
    const listResp = await fetch('http://127.0.0.1:9222/json/list');
    const list = await listResp.json();
    let tab = list.find(t => t.type === 'page');

    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    let idCounter = 1;
    const pending = new Map();

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = idCounter++;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      }
    };

    await new Promise(r => ws.onopen = r);
    await send('Page.enable');
    await send('Page.navigate', { url: `http://localhost:4173/test_sym.html?r=${Date.now()}` });
    await new Promise(r => setTimeout(r, 6000));

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const cleanSym = sym.replace(/[^a-zA-Z0-9]/g, '_');
    fs.writeFileSync(`scratch/shot_${cleanSym}.png`, Buffer.from(shot.data, 'base64'));
    console.log(`Saved scratch/shot_${cleanSym}.png`);

    ws.close();
  }
}

run().catch(err => console.error(err));
