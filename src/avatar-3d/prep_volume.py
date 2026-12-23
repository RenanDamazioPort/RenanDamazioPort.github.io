"""Prepara a base do avatar: troca a textura pela reprojetada (2048) e dá volume
ao bigode, às sobrancelhas e ao cavanhaque (empurra a superfície para fora, arredondado).
Uso: python3 b_prep.py -- entrada.glb textura.png saida.glb
"""
import bpy, bmesh, sys, math
import numpy as np
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
SRC, TEXP, OUT = args

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
me = ob.data

# ---- textura nova
if TEXP != 'original':
    img = bpy.data.images.load(TEXP)
    img.name = 'avatar_2048'
    for n in me.materials[0].node_tree.nodes:
        if n.type == 'TEX_IMAGE':
            n.image = img
else:
    img = [n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]
W, H = img.size
px = np.array(img.pixels[:], np.float32).reshape(H, W, 4)

# ---- cor da textura em cada vértice (média dos loops)
uvl = me.uv_layers.active.data
col = np.zeros((len(me.vertices), 3)); cnt = np.zeros(len(me.vertices))
for poly in me.polygons:
    for li, vi in zip(poly.loop_indices, poly.vertices):
        u, v = uvl[li].uv
        x = min(W - 1, max(0, int(u * W))); y = min(H - 1, max(0, int(v * H)))
        col[vi] += px[y, x, :3]; cnt[vi] += 1
col /= np.maximum(cnt, 1)[:, None]
lum = col.mean(1)

# ---- regiões de pelo (frente do rosto) e espessura máxima de cada uma
REGIONS = [  # nome, (xmin, xmax), (zmin, zmax), espessura
    ('bigode', (-0.175, 0.170), (-0.045, 0.040), 0.013),
    ('sobrancelhas', (-0.200, 0.195), (0.165, 0.265), 0.008),
    ('cavanhaque', (-0.065, 0.060), (-0.125, -0.055), 0.008),
]
co = np.array([v.co[:] for v in me.vertices])
nrm = np.array([v.normal[:] for v in me.vertices])
front = (co[:, 1] < -0.12) & (nrm[:, 1] < -0.2)
dark = np.clip((0.30 - lum) / 0.12, 0, 1)            # 1 = pelo escuro, 0 = pele (valores sRGB)
weight = np.zeros(len(co)); thick = np.zeros(len(co))
for name, (x0, x1), (z0, z1), t in REGIONS:
    inr = front & (co[:, 0] > x0) & (co[:, 0] < x1) & (co[:, 2] > z0) & (co[:, 2] < z1)
    weight = np.where(inr, np.maximum(weight, dark), weight)
    thick = np.where(inr, t, thick)
    print(name, 'vértices de pelo', int((inr & (dark > 0.5)).sum()))

# ---- suaviza o peso pelos vizinhos: perfil arredondado, sem degrau na borda
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
nbrs = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
bm.free()
w = weight.copy()
for _ in range(6):
    w = np.array([(w[i] * 2 + sum(w[j] for j in nb)) / (2 + len(nb)) if nb else w[i] for i, nb in enumerate(nbrs)])
w = np.clip(w * 1.25, 0, 1)
prof = w * w * (3 - 2 * w)                            # smoothstep
off = prof * thick
for i, v in enumerate(me.vertices):
    if off[i] > 1e-5:
        v.co = v.co + v.normal * off[i]
me.update()
print('vértices deslocados', int((off > 1e-4).sum()), 'máx', round(float(off.max()), 4))

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_image_format='WEBP')
print('PREP_OK', OUT)
