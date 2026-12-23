"""Monta o avatar animável: óculos, pálpebras (piscar), sorriso e ossos de cabeça/pescoço.
Uso: python3 b_build.py -- entrada.glb saida.glb saida.blend
"""
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT_GLB, OUT_BLEND = args[0], args[1], args[2]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
head = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
head.name = 'Avatar'
# aplica transformações e tira o empty do import
for o in list(bpy.context.scene.objects):
    if o.type == 'EMPTY':
        head.parent = None
        bpy.data.objects.remove(o)
bpy.context.view_layer.objects.active = head
head.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = head.data
bvh = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())

def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def surf_front(x, z):
    h = bvh.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0)))
    return h

# ---------------------------------------------------------------- medidas do rosto
EYES = {  # centro x, centro z, meia largura, meia altura (região branca + folga)
    'L': dict(cx=-0.090, cz=0.121, wx=0.060, wz=0.033, ztop=0.150),   # olho do lado -X
    'R': dict(cx=0.082, cz=0.121, wx=0.062, wz=0.033, ztop=0.150),    # olho do lado +X
}
MOUTH_CORNERS = [(-0.095, -0.040), (0.088, -0.040)]

# ---------------------------------------------------------------- materiais
def mat_plastic():
    m = bpy.data.materials.new('Oculos_Plastico')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.012, 0.012, 0.014, 1)
    b.inputs['Roughness'].default_value = 0.12
    b.inputs['Specular IOR Level'].default_value = 0.5
    if 'Coat Weight' in b.inputs:
        b.inputs['Coat Weight'].default_value = 0.0
        b.inputs['Coat Roughness'].default_value = 0.25
    return m

def mat_lens():
    m = bpy.data.materials.new('Oculos_Lente')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (1, 1, 1, 1)
    b.inputs['Roughness'].default_value = 0.02
    b.inputs['IOR'].default_value = 1.05
    b.inputs['Transmission Weight'].default_value = 1.0
    return m

# ---------------------------------------------------------------- óculos
def rounded_rect(cx, cz, w, h, r, seg=6):
    """Pontos (x, z) de um retângulo arredondado, anti-horário.
    r pode ser um número ou (sup_dir, sup_esq, inf_esq, inf_dir)."""
    rs = r if isinstance(r, (tuple, list)) else (r, r, r, r)
    pts = []
    corners = [(cx + w / 2 - rs[0], cz + h / 2 - rs[0], 0, rs[0]), (cx - w / 2 + rs[1], cz + h / 2 - rs[1], 90, rs[1]),
               (cx - w / 2 + rs[2], cz - h / 2 + rs[2], 180, rs[2]), (cx + w / 2 - rs[3], cz - h / 2 + rs[3], 270, rs[3])]
    for (x0, z0, a0, rr) in corners:
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((x0 + rr * math.cos(a), z0 + rr * math.sin(a)))
    return pts

def build_glasses():
    PLANE_Y = -0.242      # frente da armação
    DEPTH = 0.024         # espessura da armação (em y)
    RIM = 0.025           # largura do aro visto de frente
    LZ, LH = 0.128, 0.118  # centro e altura das lentes
    lenses = [(-0.101, 0.170), (0.095, 0.170)]   # (centro x, largura)
    WRAP = math.radians(7)

    bm = bmesh.new()
    lens_bm = bmesh.new()
    for idx, (lx, lw) in enumerate(lenses):
        # cantos quase retos; o canto de baixo do lado do nariz é mais cavado
        if idx == 0:   # lente do lado -X: nariz fica à direita (inf_dir)
            r_out, r_in = (0.028, 0.028, 0.026, 0.044), (0.014, 0.014, 0.013, 0.030)
        else:          # lente do lado +X: nariz fica à esquerda (inf_esq)
            r_out, r_in = (0.028, 0.028, 0.044, 0.026), (0.014, 0.014, 0.030, 0.013)
        outer = rounded_rect(lx, LZ, lw, LH, r_out)
        inner = rounded_rect(lx, LZ, lw - 2 * RIM, LH - 2 * RIM, r_in)
        # aro: anel entre contorno externo e interno, extrudado em y
        def ring_verts(pts, y):
            return [bm.verts.new((x, y, z)) for x, z in pts]
        of, inf_ = ring_verts(outer, PLANE_Y), ring_verts(inner, PLANE_Y)
        ob_, ib_ = ring_verts(outer, PLANE_Y + DEPTH), ring_verts(inner, PLANE_Y + DEPTH)
        n = len(outer)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((of[i], of[j], inf_[j], inf_[i]))       # frente
            bm.faces.new((ob_[j], ob_[i], ib_[i], ib_[j]))       # trás
            bm.faces.new((of[j], of[i], ob_[i], ob_[j]))         # borda externa
            bm.faces.new((inf_[i], inf_[j], ib_[j], ib_[i]))     # borda interna
        # lente
        lv = [lens_bm.verts.new((x, PLANE_Y + DEPTH * 0.5, z)) for x, z in inner]
        lens_bm.faces.new(lv)
        # curvatura (wrap): gira cada lado em torno da borda interna
        side = -1 if idx == 0 else 1
        pivot_x = lx - side * lw / 2
        rot = Matrix.Rotation(-side * WRAP, 4, 'Z')
        for coll in (bm.verts, lens_bm.verts):
            for v in coll:
                if (side < 0 and v.co.x < pivot_x + 0.0001) or (side > 0 and v.co.x > pivot_x - 0.0001):
                    if (side < 0 and v.co.x <= lx + lw / 2 + 0.001) or (side > 0 and v.co.x >= lx - lw / 2 - 0.001):
                        if getattr(v, 'tag', False) is False:
                            p = v.co - Vector((pivot_x, PLANE_Y, 0))
                            v.co = (rot @ p) + Vector((pivot_x, PLANE_Y, 0))
                            v.tag = True
        for coll in (bm.verts, lens_bm.verts):
            for v in coll:
                v.tag = True

    # ponte entre as lentes (barra na altura do topo)
    def box(p0, p1, zc, hz):
        x0, y0 = p0; x1, y1 = p1
        vs = [bm.verts.new(c) for c in [
            (x0, y0, zc - hz), (x1, y1, zc - hz), (x1, y1 + DEPTH, zc - hz), (x0, y0 + DEPTH, zc - hz),
            (x0, y0, zc + hz), (x1, y1, zc + hz), (x1, y1 + DEPTH, zc + hz), (x0, y0 + DEPTH, zc + hz)]]
        for f in [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]:
            bm.faces.new([vs[i] for i in f])
    inner_l = lenses[0][0] + lenses[0][1] / 2 - RIM * 0.5
    inner_r = lenses[1][0] - lenses[1][1] / 2 + RIM * 0.5
    box((inner_l, PLANE_Y + 0.003), (inner_r, PLANE_Y + 0.003), LZ + 0.022, 0.014)

    # hastes: da quina externa superior até atrás da orelha
    def temple(sign):
        lx, lw = lenses[0] if sign < 0 else lenses[1]
        outer_x = lx + sign * lw / 2
        # posição da quina já com o wrap aplicado
        pivot_x = lx - sign * lw / 2
        p = Vector((outer_x - pivot_x, 0, 0))
        p = Matrix.Rotation(-sign * WRAP, 3, 'Z') @ p
        start = Vector((pivot_x + p.x, PLANE_Y + p.y + DEPTH * 0.6, LZ + LH / 2 - 0.020))
        mid = Vector((sign * 0.232, 0.045, LZ + 0.034))
        end = Vector((sign * 0.222, 0.085, LZ - 0.035))
        T, HZ = 0.011, 0.010
        for a, b_ in ((start, mid), (mid, end)):
            d = (b_ - a).normalized()
            side_v = d.cross(Vector((0, 0, 1))).normalized() * T
            up = Vector((0, 0, HZ))
            vs = [bm.verts.new(c) for c in [a - side_v - up, b_ - side_v - up, b_ + side_v - up, a + side_v - up,
                                              a - side_v + up, b_ - side_v + up, b_ + side_v + up, a + side_v + up]]
            for f in [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]:
                bm.faces.new([vs[i] for i in f])
    temple_starts = {}
    for sg in (-1, 1):
        lx, lw = lenses[0] if sg < 0 else lenses[1]
        pivot_x = lx - sg * lw / 2
        p = Matrix.Rotation(-sg * WRAP, 3, 'Z') @ Vector((lx + sg * lw / 2 - pivot_x, 0, 0))
        temple_starts[sg] = Vector((pivot_x + p.x - sg * 0.006, PLANE_Y + p.y + DEPTH * 0.7, LZ + LH / 2 - 0.018))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    frame_me = bpy.data.meshes.new('Oculos_Armacao')
    bm.to_mesh(frame_me); bm.free()
    frame = bpy.data.objects.new('Oculos_Armacao', frame_me)
    bpy.context.scene.collection.objects.link(frame)
    frame_me.materials.append(mat_plastic())
    for p in frame_me.polygons:
        p.use_smooth = True
    bev = frame.modifiers.new('bevel', 'BEVEL'); bev.width = 0.0038; bev.segments = 3; bev.limit_method = 'ANGLE'
    lens_me = bpy.data.meshes.new('Oculos_Lentes')
    lens_bm.to_mesh(lens_me); lens_bm.free()
    lens = bpy.data.objects.new('Oculos_Lentes', lens_me)
    bpy.context.scene.collection.objects.link(lens)
    lens_me.materials.append(mat_lens())
    frame.data['temple_starts'] = {str(k): list(v) for k, v in temple_starts.items()}
    return frame, lens

frame, lens = build_glasses()

def side_x(sg, y, z, default):
    h = bvh.ray_cast(Vector((sg * 1.0, y, z)), Vector((-sg, 0, 0)))
    return abs(h[0].x) if h[0] is not None else default

def build_temples(frame):
    """Hastes como curva arredondada: rente à cabeça, apoiadas no alto da orelha e descendo por trás dela."""
    starts = {int(k): Vector(v) for k, v in frame.data['temple_starts'].items()}
    objs = []
    for sg in (-1, 1):
        st = starts[sg]
        zr = 0.176                                         # altura da haste: logo acima da orelha
        pts = [st,
               Vector((sg * (side_x(sg, -0.10, zr, 0.16) + 0.010), -0.10, zr + 0.004)),
               Vector((sg * (side_x(sg, -0.02, zr, 0.19) + 0.009), -0.02, zr)),
               Vector((sg * (side_x(sg, 0.06, 0.185, 0.21) + 0.007), 0.06, zr - 0.004)),   # sobre a raiz da orelha
               Vector((sg * (side_x(sg, 0.115, 0.17, 0.21) + 0.006), 0.115, 0.158)),       # começa a descer atrás da orelha
               Vector((sg * (side_x(sg, 0.135, 0.12, 0.20) + 0.004), 0.135, 0.118)),
               Vector((sg * (side_x(sg, 0.13, 0.08, 0.19) + 0.003), 0.128, 0.082))]        # ponta encostada atrás da orelha
        cu = bpy.data.curves.new(f'Haste_{sg}', 'CURVE'); cu.dimensions = '3D'
        sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
        for bp, p in zip(sp.bezier_points, pts):
            bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        cu.bevel_depth = 0.0078; cu.bevel_resolution = 3; cu.resolution_u = 10
        cu.use_fill_caps = True
        ob = bpy.data.objects.new(f'Haste_{sg}', cu)
        bpy.context.scene.collection.objects.link(ob)
        ob.scale = (1, 1, 1)
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.selected_objects: o.select_set(False)
        ob.select_set(True)
        bpy.ops.object.convert(target='MESH')
        ob.data.materials.clear(); ob.data.materials.append(frame.data.materials[0])
        for poly in ob.data.polygons: poly.use_smooth = True
        objs.append(ob)
    # rebites prateados nos cantos de cima, na frente
    mat = bpy.data.materials.new('Oculos_Rebite'); mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (0.75, 0.75, 0.78, 1); bsdf.inputs['Metallic'].default_value = 1.0
    bsdf.inputs['Roughness'].default_value = 0.25
    for sg in (-1, 1):
        st = starts[sg]
        bpy.ops.mesh.primitive_cylinder_add(radius=0.0042, depth=0.004, vertices=16,
                                            location=(st.x - sg * 0.010, st.y - 0.0183, st.z + 0.002), rotation=(math.radians(90), 0, 0))
        rv = bpy.context.active_object; rv.name = f'Rebite_{sg}'
        rv.data.materials.append(mat)
        objs.append(rv)
    # junta hastes e rebites na armação
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    frame.select_set(True); bpy.context.view_layer.objects.active = frame
    bpy.ops.object.modifier_apply(modifier='bevel')
    bpy.ops.object.join()
    return frame

frame = build_temples(frame)

# ---------------------------------------------------------------- pálpebras (piscar)
def skin_uv_at(x, z):
    h = surf_front(x, z)
    poly = me.polygons[h[2]]
    from mathutils.geometry import barycentric_transform
    vs = [me.vertices[i].co for i in poly.vertices[:3]]
    uvs = [me.uv_layers.active.data[li].uv for li in poly.loop_indices[:3]]
    uv = barycentric_transform(h[0], vs[0], vs[1], vs[2], *(Vector((u.x, u.y, 0)) for u in uvs))
    return (uv.x, uv.y)

def build_lid(key, e):
    """Duplica a superfície do olho como pálpebra cor de pele. Base = aberta (recolhida no vinco)."""
    cx, cz, wx, wz, ztop = e['cx'], e['cz'], e['wx'], e['wz'], e['ztop']
    bm = bmesh.new(); bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    keep = set()
    for f in bm.faces:
        c = f.calc_center_median()
        if c.y > -0.12:
            continue
        nx = (c.x - cx) / (wx + 0.012); nz = (c.z - cz) / (wz + 0.012)
        if nx * nx + nz * nz < 1.0:
            keep.add(f.index)
    for f in [f for f in bm.faces if f.index not in keep]:
        bm.faces.remove(f)
    for v in [v for v in bm.verts if not v.link_faces]:
        bm.verts.remove(v)
    bm.verts.index_update(); bm.faces.index_update()
    bm.normal_update()
    closed = {}
    for v in bm.verts:
        closed[v.index] = v.co + v.normal * 0.0028
    lid_me = bpy.data.meshes.new(f'Palpebra_{key}')
    bm.to_mesh(lid_me); bm.free()
    lid = bpy.data.objects.new(f'Palpebra_{key}', lid_me)
    bpy.context.scene.collection.objects.link(lid)
    lid_me.materials.append(me.materials[0])
    # todos os UVs apontam para um ponto de pele na pálpebra superior
    su, sv = skin_uv_at(cx, ztop + 0.012)
    for l in lid_me.uv_layers.active.data:
        l.uv = (su, sv)
    # posição aberta: cada vértice sobe até a linha do vinco (arco) e cola na superfície
    open_pos = {}
    for v in lid_me.vertices:
        c = closed[v.index]
        nx = (c.x - cx) / (wx + 0.012)
        zline = ztop + 0.004 - 0.010 * nx * nx
        h = surf_front(c.x, zline)
        y = (h[0].y if h[0] is not None else c.y) - 0.0016
        open_pos[v.index] = Vector((c.x, y, zline))
    for v in lid_me.vertices:
        v.co = open_pos[v.index]
    lid.shape_key_add(name='Basis')
    sk = lid.shape_key_add(name=f'blink_{key}')
    for i, v in enumerate(sk.data):
        v.co = closed[i]
    for p in lid_me.polygons:
        p.use_smooth = True
    return lid

lids = [build_lid(k, e) for k, e in EYES.items()]

# ---------------------------------------------------------------- sorriso (shape key no rosto)
head.shape_key_add(name='Basis')
smile = head.shape_key_add(name='smile')
for i, v in enumerate(me.vertices):
    co = v.co
    if co.y > -0.10:
        continue
    ax = abs(co.x)
    side = 1 if co.x > 0 else -1
    # faixa da boca/bigode (z de -0.08 a 0.04), mais forte perto da linha da boca
    band = math.exp(-((co.z + 0.025) ** 2) / (2 * 0.032 ** 2))
    curve = smoothstep(0.015, 0.150, ax)            # 0 no centro, 1 nas pontas
    lift = 0.030 * curve * curve * band
    out = 0.008 * curve * band
    back = 0.006 * curve * band
    off = Vector((side * out, back, lift))
    # bochechas sobem e arredondam
    dc = (ax - 0.115) ** 2 + (co.z - 0.035) ** 2
    wc = math.exp(-dc / (2 * 0.040 ** 2))
    off += Vector((side * 0.002, -0.004, 0.008)) * wc
    smile.data[i].co = co + off

# ---------------------------------------------------------------- ossos
arm_data = bpy.data.armatures.new('Rig')
rig = bpy.data.objects.new('Rig', arm_data)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
eb = arm_data.edit_bones
root = eb.new('root'); root.head = (0, 0.0, -0.50); root.tail = (0, 0.0, -0.30)
neck = eb.new('neck'); neck.head = (0, -0.02, -0.26); neck.tail = (0, -0.02, -0.17); neck.parent = root
hb = eb.new('head'); hb.head = (0, -0.02, -0.17); hb.tail = (0, -0.02, 0.20); hb.parent = neck; hb.use_connect = True
bpy.ops.object.mode_set(mode='OBJECT')

def skin_object(ob, head_weight_fn):
    for n in ('root', 'neck', 'head'):
        if n not in ob.vertex_groups:
            ob.vertex_groups.new(name=n)
    g = {n: ob.vertex_groups[n] for n in ('root', 'neck', 'head')}
    for v in ob.data.vertices:
        wh, wn, wr = head_weight_fn(v.co)
        for n, w in (('head', wh), ('neck', wn), ('root', wr)):
            if w > 0.0001:
                g[n].add([v.index], w, 'REPLACE')
    mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = rig
    ob.parent = rig

def avatar_weights(co):
    h = smoothstep(-0.215, -0.150, co.z)          # cabeça
    n = smoothstep(-0.250, -0.205, co.z) * (1 - h)  # pescoço
    r = max(0.0, 1 - h - n)
    return h, n, r

skin_object(head, avatar_weights)
for o in [frame, lens] + lids:
    skin_object(o, lambda co: (1.0, 0.0, 0.0))

# ---------------------------------------------------------------- ações de prévia
def pose_key(frame_no, head_rot=(0, 0, 0), neck_rot=(0, 0, 0)):
    pb = rig.pose.bones
    pb['head'].rotation_mode = 'XYZ'; pb['neck'].rotation_mode = 'XYZ'
    pb['head'].rotation_euler = head_rot; pb['neck'].rotation_euler = neck_rot
    pb['head'].keyframe_insert('rotation_euler', frame=frame_no)
    pb['neck'].keyframe_insert('rotation_euler', frame=frame_no)

rig.animation_data_create()
act = bpy.data.actions.new('preview')
rig.animation_data.action = act
pose_key(1)
pose_key(20, head_rot=(math.radians(-14), 0, 0), neck_rot=(math.radians(-6), 0, 0))   # olha para baixo
pose_key(40)
pose_key(60, head_rot=(0, math.radians(25), 0))                                       # vira
pose_key(80, head_rot=(0, math.radians(-25), 0))
pose_key(100)
bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, 100

# shape keys começam desligadas (o Blender 5 cria com valor 1)
for o in bpy.data.objects:
    if o.type == 'MESH' and o.data.shape_keys:
        for kb in o.data.shape_keys.key_blocks[1:]:
            kb.value = 0.0

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

# ---------------------------------------------------------------- exporta GLB
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format='GLB', use_selection=False,
                          export_morph=True, export_skins=True, export_animations=True,
                          export_apply=False, export_yup=True)
print('BUILD_OK', OUT_GLB)
