import urllib.request
import json

url = "https://eacyfcynfxijbnmkdpwm.supabase.co/rest/v1/trades"
headers = {
    "apikey": "sb_publishable_tKLVFSQWY38dFo0EbxgL8A_Ym4A9UCa",
    "Authorization": "Bearer sb_publishable_tKLVFSQWY38dFo0EbxgL8A_Ym4A9UCa",
    "Content-Type": "application/json",
    "Prefer": "return=representation"
}

payload = {
    "id": "test_trade_123",
    "stock_name": "Reliance Industries",
    "symbol": "RELIANCE",
    "entry_date": "2023-10-12",
    "entry_price": 2350.0,
    "stop_loss": 2200.0,
    "target": 2500.0,
    "quantity": 10
}

req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'), headers=headers, method='POST')

try:
    resp = urllib.request.urlopen(req)
    print("Insert response code:", resp.status)
    print(resp.read().decode('utf-8'))
except urllib.error.HTTPError as e:
    print("HTTPError:", e.code, e.read().decode('utf-8'))
except Exception as e:
    print("Error:", e)
