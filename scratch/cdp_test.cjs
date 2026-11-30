const fs = require('fs');

async function run() {
  const vResp = await fetch('http://127.0.0.1:9222/json/version');
  const vData = await vResp.json();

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
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      console.log('[Console]', msg.params.type, msg.params.args.map(a => a.value || a.description).join(' '));
    }
  };

  await new Promise(r => ws.onopen = r);
  console.log('WS Connected');

  await send('Page.enable');
  await send('Runtime.enable');

  await send('Page.navigate', { url: 'http://localhost:4173/test_chart.html' });
  console.log('Navigated, waiting 8s for TradingView...');
  await new Promise(r => setTimeout(r, 8000));

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scratch/tv_render.png', Buffer.from(shot.data, 'base64'));
  console.log('Screenshot saved to scratch/tv_render.png');

  ws.close();
}

run().catch(err => console.error('CDP Error:', err));
