#!/usr/bin/env python3
"""Aggiunge gli sprite "Followers" shiny di Essentials a data/pokemon.json.

Uso: python3 tools/build-shiny.py "PERCORSO/Followers shiny"

Come per i Followers normali (tools/build-data.py), i fogli 4x4 si dimezzano quando sono ingranditi 2x
e si impacchettano negli atlanti data/followers/shinyN.png; ogni forma riceve fs = [atlante, x, y, lato,
lato originale]. Le forme senza un foglio shiny restano senza fs (il gioco usa lo sprite normale ricolorato).
"""
import json, os, sys
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pbs_bst import load as load_pbs, essentials_id

src = sys.argv[1]
load_pbs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pbs'))
mon = json.load(open('data/pokemon.json', encoding='utf-8'))
have = set(x[:-4] for x in os.listdir(src) if x.endswith('.png'))
keys = {}
for p in mon:
    e = essentials_id(p['n'])
    if e and e not in have: e = e.split('_')[0]
    if e and e in have: keys[p['n']] = e
imgs, orig = {}, {}
for e in sorted(set(keys.values())):
    im = Image.open(os.path.join(src, e + '.png')).convert('RGBA')
    w = im.size[0]; orig[e] = w
    half = im.resize((w // 2, w // 2), Image.NEAREST)
    if half.resize((w, w), Image.NEAREST).tobytes() == im.tobytes(): im = half
    imgs[e] = im
A = 2048; atl = []; pos = {}
cur = None; x = y = sh = 0
for e in sorted(imgs, key=lambda k: -imgs[k].size[0]):
    w = imgs[e].size[0]
    if cur is None or x + w > A:
        x = 0; y += sh; sh = 0
    if cur is None or y + w > A:
        cur = Image.new('RGBA', (A, A)); atl.append(cur); x = y = sh = 0
    cur.paste(imgs[e], (x, y)); pos[e] = [len(atl) - 1, x, y, w, orig[e]]
    x += w; sh = max(sh, w)
for old in os.listdir('data/followers'):
    if old.startswith('shiny'): os.remove(os.path.join('data/followers', old))
for i, im in enumerate(atl):
    bb = im.getbbox(); im = im.crop((0, 0, A, bb[3]))
    im.save(f'data/followers/shiny{i}.png', optimize=True)
miss = []
for p in mon:
    p.pop('fs', None)
    if p['n'] in keys: p['fs'] = pos[keys[p['n']]]
    else: miss.append(p['n'])
json.dump(mon, open('data/pokemon.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('shiny', len(imgs), 'fogli in', len(atl), 'atlanti; senza foglio shiny:', len(miss), miss[:20])
