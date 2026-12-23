import bpy, math
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/home/user/avatar-3d/avatar-rig.blend')
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=64
sc.render.resolution_x=800; sc.render.resolution_y=1000; sc.render.film_transparent=True
sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.05,0.05,0.05,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.0
for name,loc,energy in [('key',(1.2,-2.2,1.6),420),('fill',(-1.8,-1.6,0.8),170),('rim',(0.3,2.2,1.8),380)]:
    L=bpy.data.lights.new(name,'AREA'); L.energy=energy; L.size=1.6
    o=bpy.data.objects.new(name,L); sc.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector((0,0,0.05))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
rig=bpy.data.objects['Rig']
if rig.animation_data: rig.animation_data.action=None
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.lens=70; cam.location=(0,-3.4,0.06); cam.rotation_euler=(math.radians(90),0,0)
sc.render.filepath='/home/user/avatar-3d/renders/poster.png'; bpy.ops.render.render(write_still=True); print('POSTER_OK')
