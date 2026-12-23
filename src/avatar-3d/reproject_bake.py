"""Reprojeta as 3 imagens originais na textura do modelo (2048 px).

1. Rasteriza o modelo em cada vista (id do triângulo, baricêntricas, profundidade).
2. Renderiza a cor atual do modelo nessa vista e calcula o fluxo óptico até a referência,
   para corrigir as pequenas diferenças de geometria do TRELLIS.
3. Para cada texel visível, busca a cor na referência já corrigida e mistura as vistas
   pelo ângulo com a superfície. Onde nenhuma vista cobre, fica a textura original.
"""
import json, sys
import numpy as np, cv2
from PIL import Image

OUT_TEX = sys.argv[1] if len(sys.argv) > 1 else '/home/user/avatar-3d/texture-2048.png'
MODE = sys.argv[2] if len(sys.argv) > 2 else 'tudo'   # 'logo' = só a frente do boné
TS = 2048
m = np.load('/home/user/avatar-3d/mesh.npz')
V, N, T, L, UV, TEX = m['V'], m['N'], m['tris'], m['loops'], m['uv'], m['tex']
align = json.load(open('/home/user/avatar-3d/align.json'))
TH, TW = TEX.shape[:2]
tex_lin = TEX[..., :3]                              # textura original (linear, de baixo para cima)

def sample_tex(uvs):
    x = np.clip((uvs[:, 0] * TW).astype(int), 0, TW - 1)
    y = np.clip((uvs[:, 1] * TH).astype(int), 0, TH - 1)
    return tex_lin[y, x]

def raster_view(view):
    a = align[view]; W = a['W']
    d = np.array(a['d'], np.float32); u = np.array(a['u'], np.float32); v = np.array(a['v'], np.float32)
    px = a['ox'] + (V @ u) * a['s']
    py = a['oy'] - (V @ v) * a['s']
    dep = V @ d                                      # menor = mais perto da câmera
    zbuf = np.full((W, W), np.inf, np.float32)
    tid = np.full((W, W), -1, np.int32)
    bary = np.zeros((W, W, 3), np.float32)
    for i, t in enumerate(T):
        x0, x1, x2 = px[t]; y0, y1, y2 = py[t]
        xmin = max(int(np.floor(min(x0, x1, x2))), 0); xmax = min(int(np.ceil(max(x0, x1, x2))), W - 1)
        ymin = max(int(np.floor(min(y0, y1, y2))), 0); ymax = min(int(np.ceil(max(y0, y1, y2))), W - 1)
        if xmax < xmin or ymax < ymin:
            continue
        den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(den) < 1e-9:
            continue
        gx, gy = np.meshgrid(np.arange(xmin, xmax + 1) + 0.5, np.arange(ymin, ymax + 1) + 0.5)
        w0 = ((y1 - y2) * (gx - x2) + (x2 - x1) * (gy - y2)) / den
        w1 = ((y2 - y0) * (gx - x2) + (x0 - x2) * (gy - y2)) / den
        w2 = 1 - w0 - w1
        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not inside.any():
            continue
        z = w0 * dep[t[0]] + w1 * dep[t[1]] + w2 * dep[t[2]]
        sub = zbuf[ymin:ymax + 1, xmin:xmax + 1]
        upd = inside & (z < sub)
        sub[upd] = z[upd]
        tid[ymin:ymax + 1, xmin:xmax + 1][upd] = i
        bb = bary[ymin:ymax + 1, xmin:xmax + 1]
        bb[upd] = np.stack([w0[upd], w1[upd], w2[upd]], -1)
    return dict(zbuf=zbuf, tid=tid, bary=bary, W=W, d=d, u=u, v=v, s=a['s'], ox=a['ox'], oy=a['oy'], path=a['path'])

def to_srgb8(c):
    c = np.clip(c, 0, 1)
    s = np.where(c <= 0.0031308, 12.92 * c, 1.055 * np.power(c, 1 / 2.4) - 0.055)
    return (s * 255).astype(np.uint8)

def from_srgb8(a):
    s = a.astype(np.float32) / 255
    return np.where(s <= 0.04045, s / 12.92, np.power((s + 0.055) / 1.055, 2.4))

views = {}
for view in align:
    if MODE == 'logo' and view != 'frente':
        continue
    print('rasterizando', view, flush=True)
    r = raster_view(view)
    W = r['W']
    # cor atual do modelo nessa vista
    tid = r['tid']; ok = tid >= 0
    uvs = np.zeros((W, W, 2), np.float32)
    lp = L[tid[ok]]                                  # loops do triângulo
    b = r['bary'][ok]
    uvs[ok] = UV[lp[:, 0]] * b[:, :1] + UV[lp[:, 1]] * b[:, 1:2] + UV[lp[:, 2]] * b[:, 2:3]
    model_img = np.zeros((W, W, 3), np.uint8)
    model_img[ok] = (np.clip(sample_tex(uvs[ok]), 0, 1) * 255).astype(np.uint8)
    ref = np.array(Image.open(r['path']).convert('RGBA'))
    ref_rgb, ref_a = ref[..., :3], ref[..., 3] / 255.0
    # ajuste afim global (ECC): corrige posição/escala/rotação sem deformar os detalhes
    def prep(img, msk):
        g = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype(np.float32)
        g = cv2.GaussianBlur(g, (0, 0), 3)
        g[~msk] = 0
        return (g - g[msk].mean()) / (g[msk].std() + 1e-6) * msk
    mm = ok & (np.arange(W)[:, None] < int(W * 0.8))     # sem os ombros
    g0 = prep(model_img, mm); g1 = prep(ref_rgb, ref_a > 0.5)
    warp = np.eye(2, 3, dtype=np.float32)
    try:
        _, warp = cv2.findTransformECC(g0, g1, warp, cv2.MOTION_AFFINE,
                                       (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), mm.astype(np.uint8), 5)
    except cv2.error as err:
        print('ECC falhou, sem ajuste', err)
    warped = cv2.warpAffine(ref_rgb, warp, (W, W), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    warped_a = cv2.warpAffine(ref_a.astype(np.float32), warp, (W, W), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    mag = np.array([abs(warp[0, 2]), abs(warp[1, 2])])
    print(view, 'afim', np.round(warp, 3).tolist())
    Image.fromarray(np.concatenate([model_img, warped, ref_rgb], 1)).resize((W * 3 // 3, W // 3)).save(
        f'/home/user/avatar-3d/renders/fluxo-{view}.jpg', quality=80)
    r['warped'] = warped.astype(np.float32) / 255; r['warped_a'] = warped_a
    views[view] = r

# ---------------------------------------------------------------- texels
print('rasterizando texels', flush=True)
acc = np.zeros((TS, TS, 3), np.float32); wsum = np.zeros((TS, TS), np.float32)
pos_map = np.zeros((TS, TS, 3), np.float32); nrm_map = np.zeros((TS, TS, 3), np.float32); cover = np.zeros((TS, TS), bool)
for i, t in enumerate(T):
    uv3 = UV[L[i]] * TS
    x0, x1, x2 = uv3[:, 0]; y0, y1, y2 = uv3[:, 1]
    xmin = max(int(np.floor(min(x0, x1, x2))), 0); xmax = min(int(np.ceil(max(x0, x1, x2))), TS - 1)
    ymin = max(int(np.floor(min(y0, y1, y2))), 0); ymax = min(int(np.ceil(max(y0, y1, y2))), TS - 1)
    den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if abs(den) < 1e-12 or xmax < xmin or ymax < ymin:
        continue
    gx, gy = np.meshgrid(np.arange(xmin, xmax + 1) + 0.5, np.arange(ymin, ymax + 1) + 0.5)
    w0 = ((y1 - y2) * (gx - x2) + (x2 - x1) * (gy - y2)) / den
    w1 = ((y2 - y0) * (gx - x2) + (x0 - x2) * (gy - y2)) / den
    w2 = 1 - w0 - w1
    inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)   # leve sobra para não abrir costura
    if not inside.any():
        continue
    P = w0[..., None] * V[t[0]] + w1[..., None] * V[t[1]] + w2[..., None] * V[t[2]]
    Nn = w0[..., None] * N[t[0]] + w1[..., None] * N[t[1]] + w2[..., None] * N[t[2]]
    sl = (slice(ymin, ymax + 1), slice(xmin, xmax + 1))
    pos_map[sl][inside] = P[inside]; nrm_map[sl][inside] = Nn[inside]; cover[sl][inside] = True

nrm_map /= np.maximum(np.linalg.norm(nrm_map, axis=2, keepdims=True), 1e-6)
ys, xs = np.where(cover)
P = pos_map[ys, xs]; Nn = nrm_map[ys, xs]
PRIOR = {'frente': 1.0, 'lado_menosX': 0.85, 'lado_maisX': 0.85}
for view, r in views.items():
    W = r['W']
    facing = Nn @ (-r['d'])
    px = r['ox'] + (P @ r['u']) * r['s']; py = r['oy'] - (P @ r['v']) * r['s']
    ix = np.clip(px.astype(int), 0, W - 1); iy = np.clip(py.astype(int), 0, W - 1)
    dep = P @ r['d']
    vis = (facing > 0.12) & (px >= 0) & (px < W) & (py >= 0) & (py < W) & (dep <= r['zbuf'][iy, ix] + 0.004)
    a = r['warped_a'][iy, ix]
    vis &= a > 0.6
    w = np.where(vis, np.clip((facing - 0.12) / 0.88, 0, 1) ** 2.5 * PRIOR[view], 0)
    col = r['warped'][iy, ix]
    acc[ys, xs] += col * w[:, None]; wsum[ys, xs] += w
    print(view, 'texels visíveis', int(vis.sum()), flush=True)

# olhos: a geometria do TRELLIS manda; perto dos olhos usa a textura original
EYES = [(-0.090, 0.121), (0.082, 0.121)]
keep = np.zeros(len(P), np.float32)
for ex, ez in EYES:
    dx = (P[:, 0] - ex) / 0.066; dz = (P[:, 2] - ez) / 0.036
    r2 = dx * dx + dz * dz
    keep = np.maximum(keep, np.clip((1.15 - r2) / 0.45, 0, 1) * (P[:, 1] < -0.12))
wsum[ys, xs] *= (1 - keep)
acc[ys, xs] *= (1 - keep)[:, None]
if MODE == 'logo':
    # só a frente do boné, com borda suave
    def ramp(v, a, b, f):
        return np.clip((v - a) / f, 0, 1) * np.clip((b - v) / f, 0, 1)
    logo = ramp(P[:, 0], -0.20, 0.18, 0.03) * ramp(P[:, 2], 0.29, 0.46, 0.025) * (Nn[:, 1] < -0.25)
    wsum[ys, xs] *= logo
    acc[ys, xs] *= logo[:, None]
# textura original ampliada como base
base = cv2.resize(tex_lin, (TS, TS), interpolation=cv2.INTER_CUBIC)
proj = acc / np.maximum(wsum, 1e-6)[..., None]
# preenche frestas pequenas (bordas de triângulo) com a cor dos vizinhos
valid = (wsum > 0.02).astype(np.float32)
pf = proj * valid[..., None]; vf = valid.copy()
for _ in range(3):
    pf_b = cv2.blur(pf, (3, 3)); vf_b = cv2.blur(vf, (3, 3))
    fill = (vf < 0.5) & (vf_b > 0.05)
    pf[fill] = pf_b[fill] / vf_b[fill][:, None]; vf[fill] = 1
proj = pf / np.maximum(vf, 1e-6)[..., None]
wsum = np.maximum(wsum, cv2.blur(wsum, (5, 5)) * (vf > 0.5))
mix = np.clip(wsum / 0.25, 0, 1)                     # transição suave nas bordas da cobertura
mix = cv2.GaussianBlur(mix, (0, 0), 1.5)
out = base * (1 - mix[..., None]) + proj * mix[..., None]
img = (np.clip(out, 0, 1) * 255).astype(np.uint8)[::-1]                            # Blender guarda de baixo para cima
Image.fromarray(img).save(OUT_TEX)
cv2.imwrite('/home/user/avatar-3d/renders/cobertura.png', (mix[::-1] * 255).astype(np.uint8))
print('BAKE_OK', OUT_TEX, 'cobertura', round(float((mix > 0.5).sum() / cover.sum()), 3))
