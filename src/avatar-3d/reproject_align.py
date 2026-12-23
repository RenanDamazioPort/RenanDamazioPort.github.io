"""Alinha cada imagem de referência (com alfa) ao modelo, pela silhueta.
Saída: align.json com escala e deslocamento por vista."""
import json
import numpy as np
from PIL import Image, ImageDraw

R = '/root/.claude/projects/-home-user/585260ad-0e93-50ba-830e-35b9ca5cf85f/tool-results/'
REFS = {
    # vista: (arquivo, direção da câmera, eixo u da imagem, eixo v da imagem)
    'frente': (R + 'image-597de2a66e887edbbfd6d89a119f5db31d88e8da3269aeeba0e175b4c5a0dbf2.webp', (0, 1, 0), (1, 0, 0), (0, 0, 1)),
    'lado_menosX': (R + 'image-823e9d0b28ca4e319b4cdf8c346e544ed08e28137ef88efbd50cae7b3502f223.webp', (1, 0, 0), (0, -1, 0), (0, 0, 1)),
    'lado_maisX': (R + 'image-ee70511693f2ca2a9658b5ca45157308f951f06a656aa67b8ae063de61636c61.webp', (-1, 0, 0), (0, 1, 0), (0, 0, 1)),
}
m = np.load('/home/user/avatar-3d/mesh.npz')
V, T = m['V'], m['tris']

def model_uv(view):
    _, d, u, v = REFS[view]
    return V @ np.array(u, np.float32), V @ np.array(v, np.float32)

def raster_mask(pu, pv, size, s, ox, oy):
    x = ox + pu * s
    y = oy - pv * s
    img = Image.new('L', (size, size), 0)
    dr = ImageDraw.Draw(img)
    pts = np.stack([x, y], 1)
    for t in T:
        dr.polygon([tuple(pts[t[0]]), tuple(pts[t[1]]), tuple(pts[t[2]])], fill=255)
    return np.array(img) > 0

out = {}
for view, (path, d, u, v) in REFS.items():
    ref = Image.open(path).convert('RGBA')
    W = ref.size[0]
    alpha = np.array(ref)[..., 3] > 128
    pu, pv = model_uv(view)
    # estimativa inicial pelo topo e pela largura da cabeça (40% de cima)
    rows = np.where(alpha.any(1))[0]; top = rows.min()
    band = alpha[top: top + int(W * 0.40)]
    cols = np.where(band.any(0))[0]
    ref_w = cols.max() - cols.min(); ref_cx = (cols.max() + cols.min()) / 2
    zmax = pv.max(); sel = pv > zmax - 0.40 * (pv.max() - pv.min())
    mod_w = pu[sel].max() - pu[sel].min(); mod_cx = (pu[sel].max() + pu[sel].min()) / 2
    s0 = ref_w / mod_w
    ox0 = ref_cx - mod_cx * s0
    oy0 = top + zmax * s0
    # refinamento em resolução 1/4, só na parte de cima (cabeça)
    q = 4; Wq = W // q
    aq = np.array(Image.fromarray(alpha.astype(np.uint8) * 255).resize((Wq, Wq), Image.BILINEAR)) > 128
    cut = int(Wq * 0.78)
    best = (-1, s0, ox0, oy0)
    for it, (rs, rp) in enumerate([(0.10, 40), (0.03, 12), (0.01, 4)]):
        s_c, ox_c, oy_c = best[1], best[2], best[3]
        for ds in np.linspace(-rs, rs, 5):
            for dx in np.linspace(-rp, rp, 5):
                for dy in np.linspace(-rp, rp, 5):
                    s = s_c * (1 + ds); ox = ox_c + dx; oy = oy_c + dy
                    mk = raster_mask(pu, pv, Wq, s / q, ox / q, oy / q)
                    a, b = mk[:cut], aq[:cut]
                    iou = (a & b).sum() / max(1, (a | b).sum())
                    if iou > best[0]:
                        best = (iou, s, ox, oy)
    out[view] = dict(path=path, d=d, u=u, v=v, s=best[1], ox=best[2], oy=best[3], iou=round(float(best[0]), 4), W=W)
    print(view, 'IoU', round(best[0], 3), 's', round(best[1], 1), 'ox', round(best[2], 1), 'oy', round(best[3], 1))
    # imagem de conferência: contorno do modelo sobre a referência
    mk = raster_mask(pu, pv, W, best[1], best[2], best[3])
    over = np.array(ref.convert('RGB')).astype(np.float32)
    edge = mk ^ np.roll(mk, 2, 0) | mk ^ np.roll(mk, 2, 1)
    over[edge] = [0, 255, 120]
    Image.fromarray(over.astype(np.uint8)).resize((W // 2, W // 2)).save(f'/home/user/avatar-3d/renders/align-{view}.jpg', quality=80)
json.dump(out, open('/home/user/avatar-3d/align.json', 'w'), indent=1)
