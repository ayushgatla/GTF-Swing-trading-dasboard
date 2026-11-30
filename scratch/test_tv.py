import urllib.request

req = urllib.request.Request('https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js', headers={'User-Agent': 'Mozilla/5.0'})
content = urllib.request.urlopen(req).read().decode('utf-8')
with open('scratch/tv_script.js', 'w', encoding='utf-8') as f:
    f.write(content)
print('Saved tv_script.js')
