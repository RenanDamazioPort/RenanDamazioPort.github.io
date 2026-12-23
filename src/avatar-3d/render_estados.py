import bpy, math, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.open_mainfile(filepath=args[0]); out = args[1]
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.device = 'CPU'
sc.render.resolution_x = sc.render.resolution_y = 520
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.04, 0.04, 0.04, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
for name, loc, energy in [('key', (1.2, -2.2, 1.6), 450), ('fill', (-1.8, -1.6, 0.8), 180), ('rim', (0.3, 2.2, 1.8), 350)]:
    L = bpy.data.lights.new(name, 'AREA'); L.energy = energy; L.size = 1.8
    o = bpy.data.objects.new(name, L); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.05)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 85
rig = bpy.data.objects['Rig']
if rig.animation_data: rig.animation_data.action = None
pb = rig.pose.bones
def set_state(blink=0, smile=0, head=(0, 0, 0), neck=(0, 0, 0)):
    for o in bpy.data.objects:
        if o.data and getattr(o.data, 'shape_keys', None):
            for kb in o.data.shape_keys.key_blocks:
                if kb.name.startswith('blink'): kb.value = blink
                if kb.name == 'smile': kb.value = smile
    for n, r in (('head', head), ('neck', neck)):
        pb[n].rotation_mode = 'XYZ'; pb[n].rotation_euler = [math.radians(a) for a in r]
def shot(name, cam_loc):
    cam.location = cam_loc
    cam.rotation_euler = (Vector((0, 0, 0.02)) - Vector(cam_loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
F = (0, -3.6, 0.15); Q = (2.0, -3.0, 0.3)
set_state(); shot('1-neutro', F); shot('2-tresquartos', Q)
set_state(blink=1); shot('3-piscando', F)
set_state(blink=0.5); shot('4-meio-piscar', F)
set_state(smile=1); shot('5-sorrindo', F)
set_state(blink=0.35, head=(-14, 0, 0), neck=(-6, 0, 0)); shot('6-olhando-baixo', F)
set_state(head=(0, 25, 0)); shot('7-virando', F)
set_state(); shot('8-perfil', (3.6, 0, 0.15))
print('STATES_OK')
