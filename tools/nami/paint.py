"""Texturas de Nami: repinta las bases CC0 con su paleta."""
import io
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def lum(im):
    return np.asarray(im.convert('RGB'), float) @ [.3, .59, .11] / 255


def ramp(l, stops):
    """Mapa de degradado: luminancia → color."""
    xs = [s[0] for s in stops]
    cs = np.array([rgb(s[1]) for s in stops])
    return np.stack([np.interp(l, xs, cs[:, c]) for c in range(3)], -1)


def img(a, alpha=None):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    if alpha is not None:
        im.putalpha(alpha)
    return im


def webp(im, q=88):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=6, exact=True)
    return b.getvalue()


def ellipse(size, box, color, blur=0, ss=3):
    m = Image.new('L', (size[0] * ss, size[1] * ss))
    ImageDraw.Draw(m).ellipse([v * ss for v in box], fill=255)
    m = m.resize(size, Image.LANCZOS)
    if blur:
        m = m.filter(ImageFilter.GaussianBlur(blur))
    return m, color


def iris():
    """Iris alto y ámbar: borde oscuro, sombra superior ciruela, luz inferior dorada y brillos grandes."""
    W, H = 512, 512
    y, x = np.mgrid[0:H, 0:W] / 1.0
    cx, cy, rx, ry = 256, 262, 116, 132
    r = np.hypot((x - cx) / rx, (y - cy) / ry)
    v = np.clip((y - (cy - ry)) / (2 * ry), 0, 1)
    c = ramp(v, [(0, '#3d1230'), (.24, '#7a2a2c'), (.46, '#c9661f'), (.68, '#f7a92e'), (.88, '#ffdf78'), (1, '#fff0a8')])
    # Fibras radiales suaves.
    an = np.arctan2(y - cy, x - cx)
    fib = (np.sin(an * 34) * .5 + np.sin(an * 21 + 1.7) * .5) * np.clip((r - .35) * 2, 0, 1) * np.clip((1 - r) * 4, 0, 1)
    c = c * (1 + .07 * fib[..., None])
    im = img(c)
    lay = lambda box, col, blur, a=1.0: im.paste(Image.new('RGBA', (W, H), col), (0, 0), ellipse((W, H), box, None, blur)[0].point(lambda t: int(t * a)))
    # Luz en media luna y pupila.
    lay((cx - 74, cy + 34, cx + 74, cy + 124), '#ffe98f', 14, .75)
    lay((cx - 40, cy - 50, cx + 40, cy + 52), '#4a1626', 5, .95)
    lay((cx - 26, cy - 36, cx + 26, cy + 34), '#250a1c', 3, 1)
    lay((cx - 34, cy + 66, cx + 34, cy + 112), '#fffbd2', 9, .7)
    # Anillo exterior.
    ring = np.clip((r - .84) / .13, 0, 1)[..., None]
    a = np.asarray(im, float)[..., :3]
    a = a * (1 - ring) + ramp(v, [(0, '#2a0b22'), (.6, '#5c1f22'), (1, '#8f4418')]) * ring
    alpha = Image.fromarray((np.clip((1.0 - r) * 60, 0, 1) * 255).astype(np.uint8))
    return img(a, alpha)


def sparkle():
    W, H = 512, 512
    out = Image.new('RGBA', (W, H), (255, 255, 255, 0))
    m = Image.new('L', (W, H))
    for box, blur, a in (((186, 158, 262, 246), 1.2, 1), ((292, 304, 326, 340), 1.2, .95), ((210, 326, 226, 342), 1, .7)):
        e = ellipse((W, H), box, None, blur)[0].point(lambda t, a=a: int(t * a))
        m = ImageChops.lighter(m, e)
    out.putalpha(m)
    return out


def face(tex, box):
    A = Image.new('RGBA', (2048, 2048), (0, 0, 0, 0))
    put = lambda k, im: A.paste(im.resize(box[k][2:], Image.LANCZOS), box[k][:2])
    s = tex('vivi', 'Face_00_SKIN').convert('RGB')
    s2 = tex('shino', 'Face_00_SKIN').convert('RGB')
    sk = np.asarray(Image.blend(s, s2, .25), float)
    # Piel más clara y rosada.
    sk = 255 - (255 - sk) * np.array([.75, .92, .92])
    put('Face_00_SKIN', img(sk))
    # Boca sin dientes marcados y con interior más claro, como en la animación dibujada.
    m = np.asarray(tex('white', 'FaceMouth').convert('RGB'), float).copy()
    m[:256, :256] = rgb('#a8434e')
    put('FaceMouth', img(m * .6 + rgb('#c9606a') * .4))
    g = np.tile(np.linspace(0, 1, 256)[:, None], (1, 512))
    put('EyeWhite', img(ramp(g, [(0, '#b79bc0'), (.40, '#cbb4cf'), (.52, '#f3e9f1'), (.62, '#fffaf8'), (1, '#fffaf8')])))
    i = iris()
    sheet = Image.new('RGBA', (1024, 512), (90, 30, 30, 0))
    sheet.paste(i, (0, 0))
    sheet.paste(i, (512, 0))
    put('EyeIris', sheet)
    hl = Image.new('RGBA', (1024, 512), (255, 255, 255, 0))
    hl.paste(sparkle(), (0, 0))
    hl.paste(sparkle(), (512, 0))
    put('EyeHighlight', hl)
    for k, src, dark, light in (('FaceEyeline', 'white', '#1a1a30', '#6a3a50'), ('FaceEyelash', 'white', '#1a1a30', '#23506a'), ('FaceBrow', 'white', '#166470', '#2f9ba0')):
        t = tex(src, k)
        put(k, img(ramp(lum(t), [(0, dark), (.55, dark), (1, light)]), t.getchannel('A')))
    # Los píxeles transparentes de las líneas conservan color oscuro para no dejar halos.
    return webp(A, 90)


TEAL = [(0, '#0b5058'), (.3, '#149a92'), (.62, '#38d3bd'), (.86, '#92f5df'), (1, '#eefff9')]


def hair(tex):
    A = Image.new('RGB', (1024, 1024))
    a = lum(tex('white', 'Hair_00_HAIR_01'))
    a = np.clip((a - np.percentile(a, 1)) / (np.percentile(a, 99.7) - np.percentile(a, 1)), 0, 1) ** .8
    b = lum(tex('shino', 'Hair_00_HAIR_01'))
    h = np.linspace(0, 1, 1024)[:, None]
    hi = np.exp(-((h - .27) / .045) ** 2)
    b = np.clip(.16 + (b - .3) * .55 + hi * np.clip((b - .62) * 1.9, 0, .6), 0, 1)
    a = .12 + a * .82
    for i, l in enumerate((a, b)):
        A.paste(img(ramp(l, TEAL)).convert('RGB'), (i * 512, 0))
    return webp(A, 86)


def lace(d, y, w, n, col):
    """Encaje: ondas con calado, dibujado sobre la tela."""
    r = w / n / 2
    for i in range(n + 1):
        x = i * 2 * r
        d.ellipse([x - r * 1.08, y - r, x + r * 1.08, y + r], fill=col)
    for i in range(n):
        x = (i * 2 + 1) * r
        d.ellipse([x - r * .22, y + r * .75, x + r * .22, y + r * 1.2], fill='#e6a9bd')


WHITE = [(0, '#9a8abf'), (.35, '#cbbfde'), (.7, '#ebe2ee'), (1, '#faf5f8')]
ROSE = [(0, '#a8486f'), (.35, '#d8718f'), (.75, '#f49cb2'), (1, '#ffc6d2')]
RIBBON = [(0, '#7d1f45'), (.35, '#c93860'), (.75, '#f0587c'), (1, '#ff9db0')]


def cloth(tex, box):
    A = Image.new('RGB', (2048, 2048), '#f6eff6')
    put = lambda k, im: A.paste(im.convert('RGB').resize(box[k][2:], Image.LANCZOS), box[k][:2])
    t = tex('white', 'Tops')
    S = t.width
    l = lum(t)
    l = np.clip((l - .52) / .44, 0, 1)
    # Blusa blanca; talle, lazo y cinta de los puños en coral.
    a = ramp(l, WHITE)
    v, u = np.mgrid[0:S, 0:S] / S
    ribbon = ((v > .17) & (v < .245) & (u > .33) & (u < .67)) | ((v > .502) & (v < .535) & (u > .262) & (u < .738))
    cuff = ((v > .444) & (v < .458)) & ((u < .262) | (u > .738))
    a = np.where((ribbon | cuff)[..., None], ramp(l, RIBBON), a)
    put('top', img(a))
    # Falda: pliegues de la muestra en rosa, cinta fina y encaje en el bajo.
    s = l[int(.532 * S):int(.945 * S)]
    # La costura vertical de los paños se borra copiando la tela vecina.
    for x in (.24, .76):
        c, k = int(x * S), int(.012 * S)
        s[:, c - k:c + k] = np.linspace(s[:, c - k - 1], s[:, c + k + 1], 2 * k, axis=1)
    s[:int(.02 * S)] = s[int(.02 * S)]
    f = img(ramp(np.clip(s * 1.05 - .02, 0, 1), ROSE)).resize((2048, 2048), Image.LANCZOS)
    shade = Image.fromarray((np.clip(.70 + s * .32, 0, 1) * 255).astype(np.uint8)).resize((2048, 2048), Image.LANCZOS)
    d = Image.new('RGBA', f.size, (0, 0, 0, 0))
    D = ImageDraw.Draw(d)
    D.rectangle([0, 1700, 2048, 1716], fill='#fff6f4')
    D.rectangle([0, 1738, 2048, 1744], fill='#fff6f4')
    D.rectangle([0, 1900, 2048, 2048], fill='#fff6f4')
    lace(D, 1900, 2048, 46, '#fff6f4')
    ink = ImageChops.multiply(d.convert('RGB'), Image.merge('RGB', [shade] * 3))
    put('skirt', Image.composite(ink, f.convert('RGB'), d.getchannel('A')))
    b = np.asarray(tex('white', 'Body_00_SKIN').convert('RGB').resize((1024, 1024), Image.LANCZOS), float)
    put('skin', img(255 - (255 - b) * np.array([.9, 1.0, 1.0])))
    s = lum(tex('shino', 'Shoes'))
    s = np.clip(s / max(.01, np.percentile(s, 99)), 0, 1)
    put('shoes', img(ramp(s, [(0, '#3f1c26'), (.4, '#7d3f3a'), (.8, '#b06a52'), (1, '#e3a583')])))
    s = lum(tex('shino', 'AccessoryNeck'))
    s = np.clip((s - np.percentile(s, 2)) / max(.01, np.percentile(s, 98) - np.percentile(s, 2)), 0, 1)
    put('bow', img(ramp(s, RIBBON)))
    # Medias claras: algo más densas en los lados, como tela fina.
    x = np.abs(np.linspace(-1, 1, 256))[None, :] % 1
    y = np.linspace(0, 1, 256)[:, None]
    g = np.clip(.96 - .30 * np.abs(np.sin(x * np.pi)) ** 3 - .10 * np.exp(-((y - .41) / .05) ** 2), 0, 1)
    put('tights', img(ramp(np.broadcast_to(g, (256, 256)), [(0, '#cfb9d2'), (.6, '#eadbe6'), (1, '#fff8f6')])))
    return webp(A, 86)
