"""Lectura mínima de un VRM (glTF binario) y escritura de un GLB con piel y expresiones."""
import io
import json
import struct
import numpy as np
from PIL import Image

T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
N = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Vrm:
    def __init__(self, path):
        d = open(path, 'rb').read()
        n = struct.unpack('<I', d[12:16])[0]
        self.j = json.loads(d[20:20 + n])
        self.b = d[28 + n:]
        assert self.j['extensions']['VRM']['meta']['licenseName'] == 'CC0', 'Solo se admiten bases CC0'
        self.world, self.parent = {}, {}

        def walk(i, p, up):
            t = self.j['nodes'][i].get('translation', [0, 0, 0])
            self.world[i] = p + np.array(t)
            self.parent[i] = up
            for c in self.j['nodes'][i].get('children', []):
                walk(c, self.world[i], i)
        for r in self.j['scenes'][0]['nodes']:
            walk(r, np.zeros(3), None)
        self.name = {i: x.get('name', '') for i, x in enumerate(self.j['nodes'])}
        self.at = {v: self.world[k] for k, v in self.name.items() if k in self.world}

    def acc(self, i):
        a = self.j['accessors'][i]
        v = self.j['bufferViews'][a['bufferView']]
        s = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        dt, n = T[a['componentType']], N[a['type']]
        return np.frombuffer(self.b, dt, a['count'] * n, s).reshape(-1, n).copy()

    def image(self, i):
        v = self.j['bufferViews'][self.j['images'][i]['bufferView']]
        s = v.get('byteOffset', 0)
        return Image.open(io.BytesIO(self.b[s:s + v['byteLength']])).convert('RGBA')

    def parts(self, mesh):
        """Primitivas de una malla: material, triángulos y atributos completos."""
        node = next(n for n in self.j['nodes'] if 'mesh' in n and self.j['meshes'][n['mesh']]['name'].startswith(mesh))
        joints = self.j['skins'][node['skin']]['joints']
        out, memo = [], {}
        for p in self.j['meshes'][node['mesh']]['primitives']:
            at = p['attributes']
            if at['POSITION'] not in memo:
                g = {k: self.acc(at[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')}
                g['JOINTS_0'] = np.array(joints)[g['JOINTS_0'].astype(int)]
                memo[at['POSITION']] = g
            out.append((self.j['materials'][p['material']]['name'], self.acc(p['indices']).reshape(-1, 3).astype(int), memo[at['POSITION']], p.get('targets', [])))
        return out


def write_glb(path, nodes, joints, meshes, images, extras=None):
    """nodes: [(nombre, padre, posición mundial)] · meshes: [dict(name, pos, nor, uv, col, j, w, idx, targets, image)]"""
    buf, views, accs = bytearray(), [], []

    def view(raw, target=None):
        while len(buf) % 4:
            buf.append(0)
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(raw), **({'target': target} if target else {})})
        buf.extend(raw)
        return len(views) - 1

    def acc(a, kind, target=None, norm=False, bounds=False):
        ct = {v: k for k, v in T.items()}[a.dtype.type]
        x = {'bufferView': view(a.tobytes(), target), 'componentType': ct, 'count': len(a), 'type': kind}
        if norm:
            x['normalized'] = True
        if bounds:
            x['min'], x['max'] = a.min(0).tolist(), a.max(0).tolist()
        accs.append(x)
        return len(accs) - 1

    index = {n[0]: i for i, n in enumerate(nodes)}
    js = []
    for name, parent, at in nodes:
        o = nodes[index[parent]][2] if parent else np.zeros(3)
        js.append({'name': name, 'translation': [round(float(v), 6) for v in np.asarray(at) - o]})
    for name, parent, _ in nodes:
        if parent:
            js[index[parent]].setdefault('children', []).append(index[name])
    ibm = []
    for n in joints:
        m = np.eye(4, dtype=np.float32)
        m[3, :3] = -np.asarray(nodes[index[n]][2])
        ibm.append(m.flatten())
    g = {'asset': {'version': '2.0', 'generator': 'tools/nami', **({'extras': extras} if extras else {})}, 'scene': 0, 'nodes': js, 'meshes': [], 'materials': [], 'textures': [], 'images': [],
         'skins': [{'joints': [index[n] for n in joints], 'inverseBindMatrices': acc(np.array(ibm, np.float32), 'MAT4'), 'skeleton': 0}]}
    for name, raw in images.items():
        g['images'].append({'name': name, 'mimeType': 'image/webp', 'bufferView': view(raw)})
        g['textures'].append({'source': len(g['images']) - 1})
        g['materials'].append({'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(g['textures']) - 1}}})
    mats = list(images)
    top = [i for i, n in enumerate(nodes) if n[1] is None]
    for m in meshes:
        n4 = lambda v: np.concatenate([np.clip(np.round(v * 127), -127, 127), np.zeros((len(v), 1))], 1).astype(np.int8)
        nor = acc(n4(m['nor']), 'VEC4', 34962, True)
        # glTF exige VEC3 para la normal: se declara con separación de 4 bytes.
        accs[nor]['type'] = 'VEC3'
        views[accs[nor]['bufferView']]['byteStride'] = 4
        w = np.round(m['w'] * 255).astype(int)
        w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1)
        at = {'POSITION': acc(m['pos'].astype(np.float32), 'VEC3', 34962, bounds=True), 'NORMAL': nor,
              'TEXCOORD_0': acc(m['uv'].astype(np.float32), 'VEC2', 34962),
              'JOINTS_0': acc(m['j'].astype(np.uint8), 'VEC4', 34962), 'WEIGHTS_0': acc(w.astype(np.uint8), 'VEC4', 34962, True)}
        if m.get('col') is not None:
            c = np.concatenate([np.clip(m['col'], 0, 1) * 255, np.full((len(m['pos']), 1), 255)], 1)
            at['COLOR_0'] = acc(np.round(c).astype(np.uint8), 'VEC4', 34962, True)
        p = {'attributes': at, 'indices': acc(m['idx'].astype(np.uint16 if len(m['pos']) < 65536 else np.uint32).reshape(-1, 1), 'SCALAR', 34963), 'material': mats.index(m['image'])}
        me = {'name': m['name'], 'primitives': [p]}
        if m.get('targets'):
            p['targets'] = [{'POSITION': acc(t.astype(np.float32), 'VEC3', 34962, bounds=True)} for t in m['targets'].values()]
            me['extras'] = {'targetNames': list(m['targets'])}
        if m.get('extras'):
            me.setdefault('extras', {}).update(m['extras'])
        g['meshes'].append(me)
        js.append({'name': m['name'], 'mesh': len(g['meshes']) - 1, 'skin': 0})
        top.append(len(js) - 1)
    g['scenes'] = [{'nodes': top}]
    while len(buf) % 4:
        buf.append(0)
    g.update(bufferViews=views, accessors=accs, buffers=[{'byteLength': len(buf)}])
    # WebP se declara con la extensión estándar.
    g['extensionsUsed'] = g['extensionsRequired'] = ['EXT_texture_webp']
    for t in g['textures']:
        t['extensions'] = {'EXT_texture_webp': {'source': t.pop('source')}}
    raw = json.dumps(g, separators=(',', ':')).encode()
    raw += b' ' * (-len(raw) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(raw) + len(buf)))
        f.write(struct.pack('<I4s', len(raw), b'JSON') + raw + struct.pack('<I4s', len(buf), b'BIN\0') + bytes(buf))
