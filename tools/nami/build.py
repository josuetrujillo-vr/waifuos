"""Convierte bases CC0 de VRoid en Nami: mezcla rasgos, peinado y ropa y la exporta a un solo GLB.

Uso: python -I tools/nami/build.py <carpeta con los .vrm> [salida.glb]
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vrm import Vrm, write_glb  # noqa: E402
import paint  # noqa: E402

SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'public/assets/nami/nami.glb'
V = {k: Vrm(f'{SRC}/{f}.vrm') for k, f in dict(shino='Sendagaya_Shino', vivi='Vivi', white='HairSample_Female').items()}
base = V['shino']
HEAD = base.at['J_Bip_C_Head']
SCALE = 1.1       # cabeza un poco mayor: proporción de anime, cuerpo adulto
SOFT = 0.42       # cuánto se acercan las facciones a unos ojos más grandes y redondos
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------- Esqueleto ----------
KEEP = {'J_Bip_C_Hips': 'hips', 'J_Bip_C_Spine': 'spine', 'J_Bip_C_Chest': 'chest', 'J_Bip_C_UpperChest': 'upper', 'J_Bip_C_Neck': 'neck', 'J_Bip_C_Head': 'head'}
for s in 'LR':
    KEEP |= {f'J_Bip_{s}_Shoulder': f'clav{s}', f'J_Bip_{s}_UpperArm': f'arm{s}', f'J_Bip_{s}_LowerArm': f'fore{s}', f'J_Bip_{s}_Hand': f'hand{s}',
             f'J_Bip_{s}_UpperLeg': f'thigh{s}', f'J_Bip_{s}_LowerLeg': f'shin{s}', f'J_Bip_{s}_Foot': f'foot{s}', f'J_Adj_{s}_FaceEye': f'eye{s}'}
    for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Little'):
        for i in (1, 2, 3):
            KEEP[f'J_Bip_{s}_{f}{i}'] = f'{f.lower()}{s}{i}'


def keep(v, i):
    while v.name[i] not in KEEP:
        i = v.parent[i]
        if i is None:
            return 'hips'
    return KEEP[v.name[i]]


nodes = []
for i in base.world:
    if base.name[i] in KEEP:
        up = base.parent[i]
        at = base.world[i]
        if 'FaceEye' in base.name[i]:
            at = HEAD + (at - HEAD) * SCALE
        nodes.append((KEEP[base.name[i]], keep(base, up) if up is not None and KEEP[base.name[i]] != 'hips' else None, at))
nodes.sort(key=lambda n: n[1] is not None)
order, done = [], set()
while len(order) < len(nodes):
    for n in nodes:
        if n[0] not in done and (n[1] is None or n[1] in done):
            order.append(n)
            done.add(n[0])
nodes = order
H = lambda x, y, z: HEAD + np.array([x, y, z])
HAIR = [('bang', 'head', H(0, .2, -.07)), ('sideL', 'head', H(-.085, .1, -.05)), ('sideR', 'head', H(.085, .1, -.05)), ('sideL2', 'sideL', H(-.09, -.02, -.05)), ('sideR2', 'sideR', H(.09, -.02, -.05))]
# Coletas altas: la línea central sale de la goma, sube un poco y cae hasta la altura de las rodillas.
TAIL = np.array([[.096, .160, .038], [.150, .186, .046], [.204, .130, .056], [.240, .014, .064], [.258, -.126, .070], [.270, -.276, .072], [.286, -.426, .072], [.306, -.572, .076], [.334, -.722, .086]])
SEGS = len(TAIL) - 1
for n, s in (('L', -1), ('R', 1)):
    HAIR += [(f'tail{n}{i}', f'tail{n}{i - 1}' if i else 'head', H(*(TAIL[i] * [s, 1, 1] * SCALE))) for i in range(SEGS)]
HIPS = base.at['J_Bip_C_Hips']
nodes += HAIR + [('skirt', 'hips', HIPS)]
JOINTS = [n[0] for n in nodes]
JI = {n: i for i, n in enumerate(JOINTS)}


def skin(v, g, ids):
    names = {i: JI[keep(v, i)] for i in np.unique(g['JOINTS_0'][ids])}
    j = np.vectorize(names.get)(g['JOINTS_0'][ids])
    w = g['WEIGHTS_0'][ids].astype(float)
    return j, w / np.maximum(w.sum(1, keepdims=True), 1e-6)


def weights(rows):
    """Lista de {hueso: peso} → matrices de 4 influencias."""
    j, w = np.zeros((len(rows), 4), int), np.zeros((len(rows), 4))
    for r, row in enumerate(rows):
        for k, (n, x) in enumerate(sorted(row.items(), key=lambda t: -t[1])[:4]):
            j[r, k], w[r, k] = JI[n], x
    return j, w / w.sum(1, keepdims=True)


def cut(tri, mask):
    """Se queda con los triángulos cuyos tres vértices cumplen la máscara y compacta."""
    t = tri[mask[tri].all(1)]
    ids, inv = np.unique(t, return_inverse=True)
    return ids, inv.reshape(-1, 3)


def normals(pos, idx):
    """Normales suaves uniendo vértices duplicados en las costuras."""
    _, inv = np.unique(np.round(pos, 5), axis=0, return_inverse=True)
    inv = inv.ravel()
    f = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    acc = np.zeros((inv.max() + 1, 3))
    for c in range(3):
        np.add.at(acc, inv[idx[:, c]], f)
    n = acc[inv]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def outward(pos, idx, nor):
    """Corrige las normales que miran hacia dentro del mechón: el contorno las necesita hacia fuera."""
    f = np.zeros_like(pos)
    n = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    for c in range(3):
        np.add.at(f, idx[:, c], n)
    f /= np.maximum(np.linalg.norm(f, axis=1, keepdims=True), 1e-12)
    return np.where((f * nor).sum(1, keepdims=True) < .15, f, nor)


def join(name, image, parts, targets=None):
    o, d = 0, {k: [] for k in ('pos', 'nor', 'uv', 'col', 'j', 'w', 'idx')}
    for p in parts:
        n = len(p['pos'])
        for k in d:
            if k == 'idx':
                d[k].append(p['idx'] + o)
            else:
                d[k].append(p[k] if k in p else np.ones((n, 3)))
        o += n
    m = {k: np.concatenate(v) for k, v in d.items()}
    m |= {'name': name, 'image': image}
    if targets:
        m['targets'] = {t: np.concatenate([p['targets'][t] for p in parts]) for t in targets}
    print(name, len(m['pos']), 'vértices', len(m['idx']), 'triángulos')
    return m


def place(uv, box, size):
    x, y, w, h = box
    return (np.clip(uv, 0, 1) * [w, h] + [x, y]) / size


# ---------- Cara ----------
TARGETS = {'blink': 'EYE_Close', 'eyeJoy': 'EYE_Joy', 'eyeSad': 'EYE_Sorrow', 'eyeWide': 'EYE_Surprised', 'browAngry': 'BRW_Angry', 'browJoy': 'BRW_Joy', 'browSad': 'BRW_Sorrow', 'browUp': 'BRW_Surprised',
           'mouthSmile': 'MTH_Fun', 'mouthJoy': 'MTH_Joy', 'mouthSad': 'MTH_Sorrow', 'mouthA': 'MTH_A', 'mouthI': 'MTH_I', 'mouthO': 'MTH_O', 'mouthUp': 'MTH_Up'}
FACE_BOX = {'Face_00_SKIN': (0, 0, 1024, 1024), 'FaceMouth': (1024, 0, 512, 512), 'EyeWhite': (1536, 0, 512, 256), 'EyeIris': (1024, 512, 1024, 512), 'EyeHighlight': (1024, 1024, 1024, 512),
            'FaceEyeline': (0, 1024, 1024, 256), 'FaceEyelash': (0, 1280, 1024, 256), 'FaceBrow': (0, 1536, 1024, 256)}


EYE = np.array([.0355, .062, -.075])


def warp(q):
    """Agranda los ojos (más a lo alto) con una transición suave hacia el resto de la cara."""
    s = np.where(q[:, 0] < 0, -1, 1)
    d = np.stack([np.abs(q[:, 0]) - EYE[0], q[:, 1] - EYE[1]], 1)
    k = 1 - smooth(.55, 1.5, np.hypot(d[:, 0] / .026, d[:, 1] / .026))
    k *= smooth(.02, -.02, q[:, 2])
    o = q.copy()
    o[:, 0] = s * (EYE[0] + d[:, 0] * (1 + .10 * k))
    o[:, 1] = EYE[1] + d[:, 1] * (1 + .24 * k)
    return o


def face():
    a, b = base.parts('Face'), V['vivi'].parts('Face')
    names = next(m for m in base.j['meshes'] if m['name'].startswith('Face'))
    names = names.get('extras', names['primitives'][0].get('extras', {}))['targetNames']
    hb = V['vivi'].at['J_Bip_C_Head']
    mix = lambda x, y: x * (1 - SOFT) + y * SOFT
    solid, lines = [], []
    for (mat, tri, g, ta), (_, _, gb, tb) in zip(a, b):
        box = next((k for k in FACE_BOX if k in mat), None)
        if not box:
            continue
        ids, idx = cut(tri, np.ones(len(g['POSITION']), bool))
        raw = mix(g['POSITION'] - HEAD, gb['POSITION'] - hb)[ids]
        pos = warp(raw)
        if box == 'EyeIris':
            print('centro del iris', np.abs(raw).mean(0).round(4), raw.min(0).round(3), raw.max(0).round(3))
        j, w = skin(base, g, ids)
        p = {'pos': pos * SCALE + HEAD, 'nor': g['NORMAL'][ids], 'uv': place(g['TEXCOORD_0'][ids], FACE_BOX[box], 2048), 'j': j, 'w': w, 'idx': idx, 'targets': {}, 'kind': box}
        for k, t in TARGETS.items():
            i = next(i for i, n in enumerate(names) if n.endswith('Fcl_' + t))
            p['targets'][k] = (warp(raw + mix(base.acc(ta[i]['POSITION']), V['vivi'].acc(tb[i]['POSITION']))[ids]) - pos) * SCALE
        if box == 'Face_00_SKIN':
            # Cuero cabelludo del color del pelo para que no asome piel entre mechones.
            q = pos * 100
            hair = np.maximum(smooth(14.5, 16.5, q[:, 1]), smooth(1.5, 3.5, q[:, 2]) * smooth(1, 4, q[:, 1]))[:, None]
            p['col'] = 1 - hair * (1 - np.array([.07, .33, .37]))
        (solid if box in ('Face_00_SKIN', 'FaceMouth', 'EyeWhite') else lines).append(p)
    solid.sort(key=lambda p: p['kind'] != 'Face_00_SKIN')
    lines.sort(key=lambda p: ['EyeIris', 'EyeHighlight', 'FaceEyelash', 'FaceEyeline', 'FaceBrow'].index(p['kind']))
    for p in solid + lines:
        # Sombreado suave de cara: la normal se acerca a la de un óvalo.
        q = (p['pos'] - HEAD) / SCALE - [0, .075, .01]
        o = q / np.linalg.norm(q, axis=1, keepdims=True)
        n = o if p['kind'] != 'Face_00_SKIN' else p['nor'] * .35 + o * .65
        p['nor'] = n / np.linalg.norm(n, axis=1, keepdims=True)
    skin_count = sum(len(p['idx']) for p in solid if p['kind'] == 'Face_00_SKIN') * 3
    a = join('cara', 'cara', solid, TARGETS)
    a['extras'] = {'outline': skin_count}
    return a, join('rasgos', 'cara', lines, TARGETS)


# ---------- Pelo ----------
FRONT = range(6, 22)      # flequillo y mechones laterales
UPDO = [*range(22, 50), *range(66, 108)]   # nuca recogida hacia las gomas
PLAIN = set(UPDO)   # sin contorno


def spline(points, t):
    """Curva suave (Catmull-Rom) que pasa por todos los puntos; t va de 0 a len - 1."""
    p = np.concatenate([[2 * points[0] - points[1]], points, [2 * points[-1] - points[-2]]])
    i = np.clip(t.astype(int), 0, len(points) - 2)
    f = (t - i)[:, None]
    a, b, c, d = (p[i + k] for k in range(4))
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


def tail(side):
    """Una coleta: mechones aplanados que nacen juntos en la goma, se abren y acaban en punta."""
    rng = np.random.default_rng(39)
    s, out, SEG = -1 if side == 'L' else 1, [], 6
    clumps = [(k / 9 * 2 * np.pi, 1, rng.uniform(.84, 1), 1) for k in range(9)]
    clumps += [(k / 2 * 2 * np.pi + .4, .36, rng.uniform(.9, 1), 1.4) for k in range(2)]
    clumps += [(a, 1.22, l, .42) for a, l in ((.5, .62), (2.4, .74), (3.9, .55), (5.3, .8))]
    for a0, out_, length, wide in clumps:
        n = int(17 * length)
        # Más anillos arriba, donde la curva es cerrada.
        g = np.linspace(0, 1, n) ** 1.55
        t = SEGS * length * g
        f = t / SEGS
        c = spline(TAIL, t)
        d = spline(TAIL, np.minimum(t + .02, SEGS)) - spline(TAIL, np.maximum(t - .02, 0))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        u = np.cross(d, [0, 0, 1.])
        u /= np.linalg.norm(u, axis=1, keepdims=True)
        w = np.cross(d, u)
        # Volumen: estrecho en la goma, lleno a un tercio y afinado hacia la punta.
        R = np.interp(f, [0, .03, .07, .13, .2, .34, .6, .85, 1], [.008, .012, .026, .041, .052, .060, .052, .036, .024]) * out_ * (1 + .10 * np.sin(f * 11 + a0 * 2))
        an = a0 + .9 * f + .16 * np.sin(f * 8 + a0 * 3)
        c = c + (u * np.cos(an)[:, None] + w * np.sin(an)[:, None]) * R[:, None]
        # La punta se separa un poco hacia fuera.
        c += (u * np.cos(an)[:, None] + w * np.sin(an)[:, None]) * (.020 * smooth(.72, 1, g) * wide)[:, None]
        W = np.interp(g, [0, .03, .1, .3, .62, .85, 1], [.008, .010, .022, .029, .026, .015, .0004]) * wide
        T = W * np.interp(g, [0, .15, 1], [.8, .5, .42])
        rad, tan = u * np.cos(an)[:, None] + w * np.sin(an)[:, None], -u * np.sin(an)[:, None] + w * np.cos(an)[:, None]
        q = np.linspace(0, 2 * np.pi, SEG + 1)
        pos = np.stack([c + tan * (np.cos(b) * W)[:, None] + rad * (np.sin(b) * T)[:, None] for b in q], 1).reshape(-1, 3)
        k = np.arange((n - 1) * (SEG + 1)).reshape(n - 1, SEG + 1)[:, :-1].ravel()
        idx = np.concatenate([np.stack([k, k + 1, k + SEG + 1], 1), np.stack([k + 1, k + SEG + 2, k + SEG + 1], 1)])
        nor = normals(pos, idx)
        if ((pos - np.repeat(c, SEG + 1, 0)) * nor).sum() < 0:
            idx, nor = idx[:, ::-1], -nor
        # Cada vértice se reparte entre los dos tramos más cercanos.
        x = np.clip(np.repeat(t, SEG + 1) - .5, 0, SEGS - 1.001)
        i, r = x.astype(int), x - x.astype(int)
        jj, ww = weights([{f'tail{side}{a}': 1 - b, f'tail{side}{a + 1}': b} for a, b in zip(i, r)])
        uv = np.stack([np.tile(np.abs(np.linspace(-1, 1, SEG + 1)) * .5 + (a0 % 1) * .45, n), .04 + .92 * np.repeat(g, SEG + 1)], 1)
        # Sombra junto a la goma y puntas algo más profundas.
        shade = (.72 + .28 * smooth(0, .09, np.repeat(f, SEG + 1)))[:, None] * (1 - smooth(.55, 1, np.repeat(f, SEG + 1))[:, None] * np.array([.22, .10, .03]))
        if out_ < 1:
            shade = shade * .82
        if s < 0:
            idx = idx[:, ::-1]
        m = np.array([s, 1, 1])
        out.append({'plain': out_ < 1, 'pos': pos * m * SCALE + HEAD, 'nor': nor * m, 'uv': place(uv, (512, 0, 512, 1024), [1024, 1024]), 'j': jj, 'w': ww, 'idx': idx, 'col': shade})
    return out


def hair():
    out = []
    h = V['white'].at['J_Bip_C_Head']
    P = V['white'].parts('Hair001')
    for i in (*FRONT, *UPDO):
        _, tri, g, _ = P[i]
        ids, idx = cut(tri, np.ones(len(g['POSITION']), bool))
        q = g['POSITION'][ids] - h
        mx, _, mz = q[q[:, 1] < max(.1, np.median(q[:, 1]))].mean(0)
        rows = []
        # Cada mechón sigue a un solo grupo de huesos para que no se quiebre.
        for y in q[:, 1]:
            if i in UPDO:
                rows.append({'head': 1})
            elif mz < .02 and y > -.03:
                k = float(smooth(.19, .06, y)) * .8
                rows.append({'head': 1 - k, 'bang': k})
            else:
                s = 'L' if mx < 0 else 'R'
                k, k2 = float(smooth(.12, .0, y)), float(smooth(0, -.12, y))
                rows.append({'head': 1 - k, f'side{s}': k * (1 - k2), f'side{s}2': k * k2})
        j, w = weights(rows)
        out.append({'plain': i in PLAIN, 'pos': q * SCALE + HEAD, 'nor': outward(q, idx, g['NORMAL'][ids]), 'uv': place(g['TEXCOORD_0'][ids] % 1.00001, (0, 0, 512, 1024), [1024, 1024]), 'j': j, 'w': w, 'idx': idx})
    out += tail('L') + tail('R')
    out.sort(key=lambda p: p['plain'])
    m = join('pelo', 'pelo', out)
    m['extras'] = {'outline': sum(len(p['idx']) for p in out if not p['plain']) * 3}
    return m


# ---------- Ropa y cuerpo ----------
BOX = {'top': (0, 0, 1024, 1024), 'skirt': (1024, 0, 1024, 1024), 'skin': (0, 1024, 1024, 1024), 'shoes': (1024, 1024, 512, 512), 'flat': (1536, 1024, 512, 256), 'bow': (1536, 1280, 256, 256), 'tights': (1792, 1280, 256, 256)}
UPY = base.at['J_Bip_C_Hips'][1] - V['white'].at['J_Bip_C_Hips'][1]


def blouse():
    """Cuerpo del vestido de muestra hasta la cintura: mangas abullonadas, cuello alto y lazo en el talle."""
    v = V['white']
    mat, tri, g, _ = next(p for p in v.parts('Body') if 'Tops' in p[0])
    P, uv = g['POSITION'] + [0, UPY, 0], g['TEXCOORD_0']
    ids, idx = cut(tri[uv[tri][:, :, 1].max(1) < .532], np.ones(len(P), bool))
    p, u = P[ids].copy(), uv[ids]
    j, w = skin(v, g, ids)
    # Mangas: se ciñen en la muñeca y rematan en un volante corto.
    for k in np.where((u[:, 1] < .53) & ((u[:, 0] < .262) | (u[:, 0] > .738)))[0]:
        ax = abs(p[k, 0])
        c = np.array([base.at['J_Bip_L_LowerArm'][1], np.interp(ax, [.11, .33, .54], [.005, .003, -.015])])
        d = p[k, 1:] - c
        r = np.hypot(*d) + 1e-6
        p[k, 1:] = c + d * min(1, np.interp(ax, [.40, .46, .495, .515, .54, .60], [.2, .085, .042, .035, .043, .052]) / r)
    return {'pos': p, 'idx': idx, 'uv': place(u, BOX['top'], 2048), 'j': j, 'w': w, 'nor': normals(p, idx)}


SEATED = np.array([0, .575, .025])   # cadera sentada, igual que en src/room/nami.ts


def skirt(top):
    """Falda modelada ya sentada: cae de la cintura al regazo, cubre las rodillas y se posa en el asiento."""
    N, M = 64, 16
    th = np.linspace(-np.pi, np.pi, N + 1)          # 0 al frente
    h = np.linspace(0, 1, M + 1) ** .9
    v = top['uv'][:, 1] * 2048 / BOX['top'][3]
    q = top['pos'][(v > .45) & (np.abs(top['pos'][:, 0]) < .2)]
    y0 = q[:, 1].min()
    ring = q[q[:, 1] < y0 + .008]
    zc, a, b = (ring[:, 2].min() + ring[:, 2].max()) / 2, np.abs(ring[:, 0]).max(), np.ptp(ring[:, 2]) / 2
    off = SEATED - HIPS
    waist = np.stack([np.sin(th) * (a - .003), np.full(N + 1, y0 + .016 + off[1]), zc - np.cos(th) * (b - .003) + off[2]], 1)
    sg = lambda x, k: np.sign(x) * np.abs(x) ** k
    hip = np.stack([np.sin(th) * .172, -.004 - np.cos(th) * .138], 1)
    hem = np.stack([sg(np.sin(th), .86) * np.interp(np.cos(th), [-1, 0, 1], [.235, .268, .245]), np.where(np.cos(th) > 0, -.05 - .345 * sg(np.cos(th), .74), -.05 + .20 * sg(-np.cos(th), .7))], 1)

    def drape(x, z):
        """Altura de la tela sobre muslos, asiento y borde de la silla."""
        ax = np.abs(x)
        xt = .077 + .17 * np.clip(.03 - z, 0, .37)
        r = np.interp(z, [-.34, .03], [.064, .092])
        crest = .537 + r * (1 - smooth(.02, .17, z) * .75)
        floor = .494 - .050 * smooth(-.16, -.30, z) - .055 * smooth(.225, .275, ax)
        d = np.maximum(ax - xt, 0) / (r * 1.12)
        y = floor + (crest - floor) * np.exp(-1.15 * d ** 2)
        y -= .012 * np.clip(1 - ax / xt, 0, 1) ** 1.5 * smooth(-.10, -.25, z)     # la tela se hunde un poco entre las piernas
        return y - .070 * smooth(-.325, -.41, z)

    pos = np.zeros((M + 1, N + 1, 3))
    wave = np.sin(11 * th + .7 * np.sin(3 * th)) + .55 * np.sin(19 * th + 1.1)
    for i, k in enumerate(h):
        if k < .3:
            t = k / .3
            xz = waist[:, [0, 2]] * (1 - t ** .75) + hip * t ** .75
            y = waist[:, 1] * (1 - t ** 1.15) + drape(*hip.T) * t ** 1.15
        else:
            t = (k - .3) / .7
            xz = hip * (1 - t) + hem * t
            y = drape(*xz.T)
        f = wave * .0095 * smooth(.06, .9, k)
        out_ = np.stack([np.sin(th), -np.cos(th)], 1)
        pos[i] = np.stack([xz[:, 0] + out_[:, 0] * f * .7, y + np.maximum(f, -.006) * .8 * smooth(.25, .5, k), xz[:, 1] + out_[:, 1] * f * .7], 1)
    pos[:, -1] = pos[:, 0]
    pos[:, :, 2] = np.minimum(pos[:, :, 2], .152)
    pos = pos.reshape(-1, 3) - off
    k = (np.arange(M)[:, None] * (N + 1) + np.arange(N)).ravel()
    idx = np.concatenate([np.stack([k, k + 1, k + N + 1], 1), np.stack([k + 1, k + N + 2, k + N + 1], 1)])
    nor = normals(pos, idx)
    if nor[(N + 1) * (M // 2) + N // 2][1] < 0:
        idx, nor = idx[:, ::-1], -nor
    hh = np.repeat(h, N + 1)
    j, w = weights([{'spine': .5 * (1 - a), 'hips': .5 * (1 - a), 'skirt': a} for a in smooth(0, .25, hh)])
    uv = np.stack([np.tile(.5 + th / (2 * np.pi), M + 1), hh], 1)
    return {'pos': pos, 'idx': idx, 'nor': nor, 'uv': place(uv * .996 + .002, BOX['skirt'], 2048), 'j': j, 'w': w}


def front(parts, x, y):
    """Superficie delantera de la sudadera en (x, y)."""
    best = 0
    for p in parts:
        A, B, C = (p['pos'][p['idx'][:, k]] for k in range(3))
        d = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1])
        d = np.where(np.abs(d) < 1e-12, 1e-12, d)
        l1 = ((B[:, 1] - C[:, 1]) * (x - C[:, 0]) + (C[:, 0] - B[:, 0]) * (y - C[:, 1])) / d
        l2 = ((C[:, 1] - A[:, 1]) * (x - C[:, 0]) + (A[:, 0] - C[:, 0]) * (y - C[:, 1])) / d
        ok = (l1 >= 0) & (l2 >= 0) & (l1 + l2 <= 1)
        if ok.any():
            best = min(best, (l1 * A[:, 2] + l2 * B[:, 2] + (1 - l1 - l2) * C[:, 2])[ok].min())
    return best


def bow(top):
    """Moño del uniforme de muestra, más grande, posado sobre el cuello de la blusa."""
    _, tri, g, _ = next(p for p in base.parts('Body') if 'AccessoryNeck' in p[0])
    ids, idx = cut(tri, np.ones(len(g['POSITION']), bool))
    p = g['POSITION'][ids].copy()
    c = (p.min(0) + p.max(0)) / 2
    p = (p - c) * [1.5, 1.5, 1.25] + [0, 1.282, 0]
    p[:, 2] += front([top], 0, 1.282) - .006 - p[np.abs(p[:, 0]) < .02, 2].max()
    j, w = weights([{'upper': 1}] * len(p))
    return {'pos': p, 'idx': idx, 'nor': normals(p, idx), 'uv': place(g['TEXCOORD_0'][ids], BOX['bow'], 2048), 'j': j, 'w': w}


def body():
    out = []
    knee, foot = base.at['J_Bip_L_LowerLeg'], base.at['J_Bip_L_Foot']
    for mat, tri, g, _ in base.parts('Body') + [(m, t, {**g, 'POSITION': g['POSITION'] + [0, UPY, 0]}, x) for m, t, g, x in V['white'].parts('Body')]:
        P = g['POSITION']
        donor = 'F00_002' in mat
        if 'Body_00_SKIN' in mat:
            v = V['white'] if donor else base
            if donor:
                # Cuello y manos.
                for mask in (((P[:, 1] > 1.27) & (np.abs(P[:, 0]) < .09)), np.abs(P[:, 0]) > .50):
                    ids, idx = cut(tri, mask)
                    if len(ids):
                        j, w = skin(v, g, ids)
                        p = P[ids].copy()
                        # La muñeca se afina para que no atraviese el puño.
                        ax = np.abs(p[:, 0])
                        c = np.array([base.at['J_Bip_L_Hand'][1], base.at['J_Bip_L_Hand'][2]])
                        f = np.where(ax > .3, np.interp(ax, [.50, .545, .57], [.72, .80, 1]), 1)[:, None]
                        p[:, 1:] = c + (p[:, 1:] - c) * f
                        out.append({'pos': p, 'nor': g['NORMAL'][ids], 'uv': place(g['TEXCOORD_0'][ids], BOX['skin'], 2048), 'j': j, 'w': w, 'idx': idx})
                continue
            # Piernas y pies con medias; lo que tapa la falda no se exporta.
            ids, idx = cut(tri, (P[:, 1] < .66) & (P[:, 1] > .035) & (np.abs(P[:, 0]) < .3))
            if not len(ids):
                continue
            p = P[ids].copy()
            j, w = skin(v, g, ids)
            y = p[:, 1]
            # Rodilla con una transición más larga: al sentarse dobla sin pellizcos.
            for i in np.where((y > .3) & (y < .74))[0]:
                n, f = 'L' if p[i, 0] < 0 else 'R', float(smooth(knee[1] - .06, knee[1] + .06, y[i]))
                jj, ww = weights([{f'thigh{n}': f, f'shin{n}': 1 - f}])
                j[i], w[i] = jj[0], ww[0]
            cx = np.interp(y, [foot[1], knee[1], .9], [foot[0], knee[0], -.077]) * np.where(p[:, 0] < 0, 1, -1)
            an = np.arctan2(p[:, 0] - cx, -(p[:, 2] - .004)) / (2 * np.pi) + .5
            out.append({'pos': p, 'nor': normals(p, idx), 'uv': place(np.stack([an, 1 - np.clip(y / .9, 0, 1)], 1), BOX['tights'], 2048), 'j': j, 'w': w, 'idx': idx})
        elif 'Shoes' in mat and not donor:
            ids, idx = cut(tri, np.ones(len(P), bool))
            j, w = skin(base, g, ids)
            out.append({'pos': P[ids], 'nor': g['NORMAL'][ids], 'uv': place(g['TEXCOORD_0'][ids], BOX['shoes'], 2048), 'j': j, 'w': w, 'idx': idx})
    return out


top = blouse()
meshes = [*face(), hair(), join('cuerpo', 'cuerpo', [top, skirt(top), bow(top)] + body())]
tex = lambda v, sub: V[v].image(V[v].j['textures'][next(m for m in V[v].j['materials'] if sub in m['name'])['pbrMetallicRoughness']['baseColorTexture']['index']]['source'])
images = {'cara': paint.face(tex, FACE_BOX), 'pelo': paint.hair(tex), 'cuerpo': paint.cloth(tex, BOX)}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
write_glb(OUT, nodes, JOINTS, meshes, images, {'license': 'CC0-1.0', 'source': 'VRoid Studio beta samples (pixiv, CC0): Sendagaya_Shino, Vivi, HairSample_Female'})
print(OUT, os.path.getsize(OUT) // 1024, 'kB', len(JOINTS), 'huesos')
