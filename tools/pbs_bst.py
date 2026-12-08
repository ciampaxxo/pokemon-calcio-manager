"""Legge i PBS di Pokémon Essentials (pokemon.txt, pokemon_forms.txt e i Gen 9 Pack)
e restituisce il BST (somma delle BaseStats) per specie e per forma."""
import re, os

def sections(path):
    return list(_sections(path))

def _sections(path):
    cur = None
    with open(path, encoding='utf-8-sig') as f:
        for line in f:
            line = line.strip()
            m = re.match(r'^\[(.+)\]$', line)
            if m:
                cur = {'_id': m.group(1)}; yield cur; continue
            if cur is not None and '=' in line and not line.startswith('#'):
                k, v = line.split('=', 1); cur[k.strip()] = v.strip()

def norm(s):
    s = s.lower().replace('♀', 'f').replace('♂', 'm').replace('é', 'e')
    return re.sub(r'[^a-z0-9]', '', s)

def load(folder):
    base, forms, ids = {}, {}, {}
    for fn in ('pokemon.txt', 'pokemon_Gen_9_Pack.txt'):
        p = os.path.join(folder, fn)
        if not os.path.exists(p): continue
        for s in sections(p):
            if 'BaseStats' not in s: continue
            bst = sum(int(x) for x in s['BaseStats'].split(','))
            base[norm(s.get('Name', s['_id']))] = bst
            ids[s['_id']] = (s.get('Name', s['_id']), bst)
    for fn in ('pokemon_forms.txt', 'pokemon_forms_Gen_9_Pack.txt'):
        p = os.path.join(folder, fn)
        if not os.path.exists(p): continue
        for s in sections(p):
            sid = s['_id'].split(',')[0]
            if sid not in ids or 'BaseStats' not in s: continue
            name = ids[sid][0]
            forms.setdefault(norm(name), []).append((s.get('FormName', ''), sum(int(x) for x in s['BaseStats'].split(','))))
    return base, forms

# nomi scritti diversamente nei dati Pokérole
ALIAS = {'Nidoran ♀': 'Nidoran♀', 'Nidoran ♂': 'Nidoran♂', 'Flaafy': 'Flaaffy', 'Wishcash': 'Whiscash', 'Purgugly': 'Purugly',
         'Whirlpede': 'Whirlipede', 'Pykumuku': 'Pyukumuku', 'Null': 'Type: Null', 'Quaxley': 'Quaxly'}
REGIONAL = {'alola': 'alolan', 'galar': 'galarian', 'hisui': 'hisuian', 'paldea': 'paldean'}

def bst_for(name, base, forms):
    """name come nel gioco: 'Raichu (Alola)', 'Deoxys (Attack)', 'Basculegion ♂', 'Zygarde 50%'."""
    if name in ALIAS: return base.get(norm(ALIAS[name]))
    m = re.match(r'^(.*?)\s*\((.+)\)\s*$', name)
    root, tag = (m.group(1), m.group(2)) if m else (name, '')
    root = re.sub(r'\s*[♂♀]$', '', root).strip()
    key = norm(root)
    if key not in base:
        # 'Zygarde 50%' e simili: prova a togliere l'ultima parola
        parts = root.split()
        while parts and norm(' '.join(parts)) not in base: parts = parts[:-1]
        if not parts: return None
        tag = (root[len(' '.join(parts)):].strip() + ' ' + tag).strip()
        key = norm(' '.join(parts))
    if not tag: return base[key]
    words = [norm(REGIONAL.get(w.lower(), w)) for w in re.split(r'[\s,]+', tag) if w]
    best, score = None, 0
    for fname, b in forms.get(key, []):
        fn = norm(fname)
        sc = sum(1 for w in words if w and w in fn)
        if sc > score: best, score = b, sc
    return best if best is not None else base[key]
