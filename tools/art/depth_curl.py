import sys, os, math, bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(__file__))
from boot import load_mpfb
get = load_mpfb(os.path.join(os.environ['MPFB_SRC'], 'mpfb'))
import people, studio
sex = os.environ.get('SEX', 'male')
h, rig = people.build(get, sex)
studio.dress(h, sex)
pb = rig.pose.bones
def rot(b, x=0, y=0, z=0):
    pb[b].rotation_mode = 'XYZ'; pb[b].rotation_euler = (math.radians(x), math.radians(y), math.radians(z))

def barbell():
    bpy.context.view_layer.update()
    a = rig.matrix_world @ pb['wrist.L'].tail; b = rig.matrix_world @ pb['wrist.R'].tail
    mid = (a + b) / 2; d = (b - a).normalized()
    objs = []
    def cyl(center, length, r):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=length, location=center)
        o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); objs.append(o)
    cyl(mid, 1.34, 0.016)
    for s in (-1, 1):
        cyl(mid + d * 0.5 * s, 0.05, 0.22); cyl(mid + d * 0.555 * s, 0.05, 0.19); cyl(mid + d * 0.6 * s, 0.03, 0.04)   # plates + collar
    return objs

sc = bpy.context.scene
studio.stage(target=(0, 0, 1.0), cam_pos=(1.5, -3.1, 1.2), lens=50, size=512)
sc.render.film_transparent = True; sc.cycles.samples = 1; sc.cycles.use_denoising = False
for o in [o for o in sc.objects if o.type == 'MESH' and o.is_shadow_catcher]: bpy.data.objects.remove(o)   # no floor in depth
sc.view_layers[0].use_pass_z = True
sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear()
rl = nt.nodes.new('CompositorNodeRLayers'); norm = nt.nodes.new('CompositorNodeNormalize'); inv = nt.nodes.new('CompositorNodeInvert')
out = nt.nodes.new('CompositorNodeComposite')
mask = nt.nodes.new('CompositorNodeMixRGB'); mask.blend_type = 'MULTIPLY'
nt.links.new(rl.outputs['Depth'], norm.inputs[0]); nt.links.new(norm.outputs[0], inv.inputs['Color'])
nt.links.new(inv.outputs['Color'], mask.inputs[1]); nt.links.new(rl.outputs['Alpha'], mask.inputs[2]); nt.links.new(mask.outputs[0], out.inputs['Image'])
sc.render.image_settings.color_mode = 'BW'

for name, (ua_x, la_x) in [('start', (6, 8)), ('end', (4, 128))]:
    for s, d in (('L', 1), ('R', -1)):
        rot(f'upperarm01.{s}', ua_x, 0, -46 * d); rot(f'lowerarm01.{s}', la_x, 0, 0)
    for o in [o for o in sc.objects if o.name.startswith('Cylinder')]: bpy.data.objects.remove(o)
    barbell()
    studio.render(os.path.join(os.environ['OUT'], f'depth-{sex}-curl-{name}.png'))
    nt.links.new(rl.outputs['Alpha'], out.inputs['Image'])                     # silhouette for cutting out
    studio.render(os.path.join(os.environ['OUT'], f'mask-{sex}-curl-{name}.png'))
    nt.links.new(mask.outputs[0], out.inputs['Image'])
