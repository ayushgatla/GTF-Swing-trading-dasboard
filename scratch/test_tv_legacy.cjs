const fs = require('fs');

async function run() {
  const html = `<!DOCTYPE html>
<html><body style="margin:0;background:#000;">
<div id="tv_container" style="width:100vw;height:100vh;"></div>
<script type="text/javascript" src="https://s3.tradingview.com/tv.js"></script>
<script type="text/javascript">
  new TradingView.widget({
    "autosize": true,
    "symbol": "NSE:RELIANCE",
    "interval": "D",
    "timezone": "Asia/Kolkata",
    "theme": "dark",
    "style": "1",
    "locale": "en",
    "enable_publishing": false,
    "allow_symbol_change": true,
    "container_id": "tv_container"
  });
</script>
</body></html>`;

  fs.writeFileSync('dist/test_tv_legacy.html', html);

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
  await send('Page.navigate', { url: `http://localhost:4173/test_tv_legacy.html?r=${Date.now()}` });
  await new Promise(r => setTimeout(r, 7000));

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scratch/shot_tv_legacy.png', Buffer.from(shot.data, 'base64'));
  console.log('Saved shot_tv_legacy.png');

  ws.close();
}

run().catch(err => console.error(err));
