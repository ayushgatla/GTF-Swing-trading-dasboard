with open('scratch/tv_script.js', 'r', encoding='utf-8') as f:
    text = f.read()

import re
print("Matches for 'iframe':", [m.start() for m in re.finditer(r'iframe', text)])
for m in re.finditer(r'iframe', text):
    print(text[max(0, m.start()-50):min(len(text), m.end()+150)])
