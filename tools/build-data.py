#!/usr/bin/env python3
"""Genera data/pokemon.json e data/sprites.json dai dati del progetto Pokérole Companion.

Uso: python3 tools/build-data.py PERCORSO/dati.json PERCORSO/sprite.json
"""
import json, re, sys, os

src_dati, src_sprite = sys.argv[1], sys.argv[2]
mon = json.load(open(src_dati, encoding='utf-8'))['mon']
spr = json.load(open(src_sprite, encoding='utf-8'))

REG = {'Kanto': 'Kanto', 'Johto': 'Johto', 'Hoenn': 'Hoenn', 'Sinnoh': 'Sinnoh', 'Hisui': 'Sinnoh',
       'Unova': 'Unima', 'Kalos': 'Kalos', 'Alola': 'Alola', 'Galar': 'Galar', 'Paldea': 'Paldea',
       'Kitakami': 'Paldea'}
TYPES = {'Normal': 'Normale', 'Fire': 'Fuoco', 'Water': 'Acqua', 'Grass': 'Erba', 'Electric': 'Elettro',
         'Ice': 'Ghiaccio', 'Fight': 'Lotta', 'Fighting': 'Lotta', 'Poison': 'Veleno', 'Ground': 'Terra',
         'Flying': 'Volante', 'Psychic': 'Psico', 'Bug': 'Coleottero', 'Rock': 'Roccia', 'Ghost': 'Spettro',
         'Dragon': 'Drago', 'Dark': 'Buio', 'Steel': 'Acciaio', 'Fairy': 'Folletto'}
LEG = set()
for a, b in [(144, 146), (150, 151), (243, 245), (249, 251), (377, 386), (480, 494), (638, 649), (716, 721),
             (772, 773), (785, 809), (888, 898), (905, 905), (1001, 1004), (1007, 1008), (1014, 1017), (1024, 1025)]:
    LEG.update(range(a, b + 1))
BATTLE_ONLY = re.compile(r'School|Hero|Crowned|Eternamax|Stellar|Zen|Busted|Blade|Complete|Pirouette|Ultra Burst|Origin|Unbound|Gigantamax|Ash-|Terastal|Dusk Mane|Dawn Wings|Ice Rider|Shadow Rider|Black\)|White\)')
STAGE = {'First': 1, 'Second': 2, 'Final': 3, 'Unknown': 3, '': 3}

def num(m):
    try: return int(m['num'].lstrip('#'))
    except Exception: return 0

def meters(s):
    m = re.match(r'\s*([\d.,]+)\s*m', s or '')
    return float(m.group(1).replace(',', '.')) if m else 1.0

def kg(s):
    m = re.match(r'\s*([\d.,]+)\s*kg', s or '')
    return float(m.group(1).replace(',', '.')) if m else 30.0

def form(n):
    m = re.search(r'\((Alola|Galar|Hisui|Paldea)\)', n)
    return m.group(1) if m else ''

keep = []
for i, m in enumerate(mon):
    n = m['n']
    if n == 'Name' or m['sg'] in ('Mega Evolution', 'Battle Bond Form') or n.startswith(('Mega-', 'Primal')):
        continue
    if BATTLE_ONLY.search(n):
        continue
    if not m.get('reg') or m['reg'] not in REG:
        continue
    key = spr['i'][i]
    if not key or key not in spr['s']:
        continue
    keep.append((i, m, key))

out, idx_of = [], {}
for j, (i, m, key) in enumerate(keep):
    idx_of[i] = j
    out.append({
        'n': n if (n := m['n']) else '', 'num': num(m),
        'ty': [TYPES[t] for t in m['ty'] if t in TYPES],
        'st': [s[1] for s in m['st']], 'hp': m['hp'],
        'sg': STAGE.get(m['sg'], 3), 'reg': REG[m['reg']], 'leg': 1 if num(m) in LEG or '(UB-' in m['n'] else 0,
        'h': meters(m.get('h')), 'w': kg(m.get('w')), 'k': key,
        'd': spr['d'].get(key, [40, 40]), 'cat': m.get('cat', ''), 'f': form(m['n']),
        'fam': [int(x.lstrip('#')) for x in m.get('fam', []) if x.lstrip('#').isdigit()],
    })

# evoluzioni: il membro della famiglia con lo stadio successivo, preferendo la stessa forma regionale
by_num = {}
for j, p in enumerate(out):
    by_num.setdefault(p['num'], []).append(j)
for j, p in enumerate(out):
    nxt = []
    if p['sg'] < 3:
        cands = [k for f in p['fam'] for k in by_num.get(f, []) if out[k]['sg'] > p['sg'] and k != j]
        if cands:
            st = min(out[k]['sg'] for k in cands)
            cands = [k for k in cands if out[k]['sg'] == st]
            same = [k for k in cands if out[k]['f'] == p['f']]
            nxt = sorted(set(same or [k for k in cands if not out[k]['f']] or cands))
    p['evo'] = nxt
for p in out:
    del p['fam']

# BST dai PBS di Pokémon Essentials (tools/pbs)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pbs_bst import load as load_pbs, bst_for
_base, _forms = load_pbs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pbs'))
_miss = []
for p in out:
    p['bst'] = bst_for(p['n'], _base, _forms)
    if p['bst'] is None: _miss.append(p['n']); p['bst'] = 300
if _miss: print('senza BST:', _miss)

# sprite "Followers" di Essentials (fogli 4x4: giù, sinistra, destra, su) per il campo della partita in diretta.
# Con un terzo argomento (la cartella Followers) si copiano in data/followers; senza, si usano quelli già copiati.
import shutil
from pbs_bst import essentials_id
_fdir = 'data/followers'
os.makedirs(_fdir, exist_ok=True)
_src = sys.argv[3] if len(sys.argv) > 3 else None
_have = set(x[:-4] for x in os.listdir(_src or _fdir) if x.endswith('.png'))
_used = set()
for p in out:
    e = essentials_id(p['n'])
    if e and e not in _have: e = e.split('_')[0]
    if not e or e not in _have: continue
    p['fw'] = e; _used.add(e)
if _src:
    for e in _used: shutil.copyfile(os.path.join(_src, e + '.png'), os.path.join(_fdir, e + '.png'))
print('followers', len(_used), 'file per', sum(1 for p in out if 'fw' in p), 'forme')
json.dump(out, open('data/pokemon.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump({p['k']: spr['s'][p['k']] for p in out}, open('data/sprites.json', 'w'), separators=(',', ':'))
print(len(out), 'specie')
