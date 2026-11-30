with open('scratch/tv_script.js', 'r', encoding='utf-8') as f:
    text = f.read()

import re
m1 = text.find('_setSettingsQueryString')
m2 = text.find('_setHashString')
print('_setSettingsQueryString:\n', text[m1:m1+300])
print('\n_setHashString:\n', text[m2:m2+300])
