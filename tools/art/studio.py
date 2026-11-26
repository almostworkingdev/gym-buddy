import bpy, math
from mathutils import Vector

BG = (0.014, 0.016, 0.02)

def mat(name, color, rough=0.5, sss=0.0, metal=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2); b.inputs['Subsurface Scale'].default_value = 0.015
    return m

def _layer(h, name, verts, material, thickness):
    """Duplicate the body, show only `verts`, push outward: clothes/hair that follow the rig and shape."""
    vg = h.vertex_groups.new(name=name); vg.add(list(verts), 1.0, 'REPLACE')
    o = h.copy(); o.data = h.data.copy(); o.name = name; bpy.context.scene.collection.objects.link(o)
    o.parent = h.parent
    for m in list(o.modifiers):
        if m.type == 'MASK': o.modifiers.remove(m)
    mk = o.modifiers.new('only', 'MASK'); mk.vertex_group = name
    sol = o.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = thickness; sol.offset = 1.0
    sub = o.modifiers.new('smooth', 'SUBSURF'); sub.levels = sub.render_levels = 1
    o.data.materials.clear(); o.data.materials.append(material)
    for p in o.data.polygons: p.material_index = 0; p.use_smooth = True
    return o

def ponytail(h, material, top, back_y):
    """A tapered curve from the crown down the back, parented to the head bone so it follows head moves."""
    cu = bpy.data.curves.new('ponytail', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.035; cu.bevel_resolution = 6
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(3)
    pts = [(0, back_y - 0.03, top - 0.04), (0, back_y + 0.03, top - 0.10), (0, back_y + 0.05, top - 0.26), (0, back_y + 0.02, top - 0.42)]
    radius = [1.1, 1.0, 0.75, 0.25]
    for bp, co, r in zip(sp.bezier_points, pts, radius):
        bp.co = co; bp.handle_left_type = bp.handle_right_type = 'AUTO'; bp.radius = r
    tie = bpy.data.objects.new('ponytail', cu); bpy.context.scene.collection.objects.link(tie)
    tie.data.materials.append(material)
    rig = h.parent
    if rig:
        head = rig.data.bones['head']
        bpy.context.view_layer.update()
        c = tie.constraints.new('CHILD_OF'); c.target = rig; c.subtarget = 'head'
        c.inverse_matrix = (rig.matrix_world @ rig.pose.bones['head'].matrix).inverted()   # stay where drawn, follow the head

def shaped(h):
    """Vertex positions with all shape keys applied (the body as it actually looks)."""
    me = h.data
    co = [v.co.copy() for v in me.vertices]
    if me.shape_keys:
        basis = me.shape_keys.key_blocks[0].data
        for k in me.shape_keys.key_blocks[1:]:
            if k.value == 0: continue
            for i, d in enumerate(k.data): co[i] += (d.co - basis[i].co) * k.value
    return co

def dress(h, sex):
    skin = skin_material()
    cloth = mat('cloth', (0.02, 0.022, 0.026), 0.8, spec=0.2)
    shoe = mat('shoe', (0.9, 0.9, 0.9), 0.55)
    hair = mat('hair', (0.012, 0.009, 0.007), 0.65, spec=0.3)
    eye = eye_material()
    h.data.materials.clear(); h.data.materials.append(skin)
    for p in h.data.polygons: p.material_index = 0; p.use_smooth = True
    me = h.data; CO = shaped(h)
    grp = {g.name: g.index for g in h.vertex_groups}
    def members(name):
        gi = grp[name]; return {v.index for v in me.vertices if any(g.group == gi and g.weight > 0.5 for g in v.groups)}
    body = members('body')
    zs = [CO[v].z for v in body]; bot, top = min(zs), max(zs); H = top - bot
    tights = members('helper-tights')
    f = lambda v: (CO[v].z - bot) / H
    core = lambda v: abs(CO[v].x) < 0.3   # excludes hands, which hang out wide in the rest pose
    if sex == 'male':
        _layer(h, 'shorts', {v for v in tights if 0.29 < f(v) < 0.55 and core(v)}, cloth, 0.022)   # knee-length, loose
    else:
        _layer(h, 'leggings', {v for v in tights if 0.07 < f(v) < 0.54 and core(v)}, cloth, 0.004)
        _layer(h, 'top', {v for v in tights if 0.705 < f(v) < 0.785 and abs(CO[v].x) < 0.17}, cloth, 0.004)
    _layer(h, 'shoes', {v for v in body if f(v) < 0.055}, shoe, 0.022)
    if sex == 'male':
        scalp = {v for v in body if f(v) > 0.962 or (f(v) > 0.915 and CO[v].y > 0.035)}
        _layer(h, 'haircap', scalp, hair, 0.002)        # dark base under the strands (fade look)
        hair_strands(h, 'haircap', 0.018)
    else:
        _layer(h, 'haircap', {v for v in body if f(v) > 0.958 or (f(v) > 0.885 and CO[v].y > 0.02)}, hair, 0.012)
        head = [CO[v] for v in body if f(v) > 0.88]
        ponytail(h, hair, max(c.z for c in head), max(c.y for c in head))
    for e in ('helper-l-eye', 'helper-r-eye'):
        o = _layer(h, e + '-show', members(e), eye, 0.0005); o.modifiers.remove(o.modifiers['thick'])
    sub = h.modifiers.new('smooth', 'SUBSURF'); sub.levels = sub.render_levels = 1

def stage(target, cam_pos, lens=50, size=720):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = size
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*BG, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    sc.render.film_transparent = True   # app supplies its own background
    bpy.ops.mesh.primitive_plane_add(size=40); floor = bpy.context.object; floor.is_shadow_catcher = True
    def light(name, loc, energy, color, size=2.0):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.color = color; d.size = size
        o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light('key', (2.2, -2.8, 3.2), 420, (1, 0.94, 0.86), 2.2)
    light('rimO', (-2.2, 2.0, 2.4), 750, (1, 0.42, 0.21), 1.0)
    light('rimB', (2.3, 2.2, 1.8), 420, (0.3, 0.79, 0.94), 1.0)
    light('fill', (-2.6, -2.6, 1.0), 70, (0.8, 0.85, 1), 3)
    cam = bpy.data.cameras.new('cam'); cam.lens = lens
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); co.location = cam_pos
    co.rotation_euler = (Vector(target) - Vector(cam_pos)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co

def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

# ---------- v2 look: definition, skin detail, hair strands, eyes, gym light ----------
def skin_material(tone=(0.22, 0.105, 0.055)):
    """Tan skin with crevice darkening (muscle definition), fine bump, light sheen."""
    m = bpy.data.materials.new('skin2'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; Lk = nt.links
    b = N['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.45; b.inputs['Specular IOR Level'].default_value = 0.45
    b.inputs['Subsurface Weight'].default_value = 0.12; b.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2); b.inputs['Subsurface Scale'].default_value = 0.012
    b.inputs['Coat Weight'].default_value = 0.04; b.inputs['Coat Roughness'].default_value = 0.3   # slight sweat sheen
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 16; ao.inputs['Distance'].default_value = 0.06
    ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[0].color = (0.35, 0.3, 0.28, 1)
    ramp.color_ramp.elements[1].position = 0.95; ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1.0
    mix.inputs[6].default_value = (*tone, 1)
    Lk.new(ao.outputs['AO'], ramp.inputs['Fac']); Lk.new(ramp.outputs['Color'], mix.inputs[7]); Lk.new(mix.outputs[2], b.inputs['Base Color'])
    noise = N.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 900; noise.inputs['Detail'].default_value = 4
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.08; bump.inputs['Distance'].default_value = 0.0004
    Lk.new(noise.outputs['Fac'], bump.inputs['Height']); Lk.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m

def eye_material():
    m = bpy.data.materials.new('eye2'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = 0.05; b.inputs['Coat Weight'].default_value = 1.0
    geo = N.new('ShaderNodeNewGeometry'); dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = (0, -1, 0)
    ramp = N.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    e[0].position = 0.86; e[0].color = (0.85, 0.83, 0.8, 1); e[1].position = 0.9; e[1].color = (0.09, 0.05, 0.025, 1)
    p = ramp.color_ramp.elements.new(0.975); p.color = (0.01, 0.01, 0.01, 1)
    Lk.new(geo.outputs['Normal'], dot.inputs[0]); Lk.new(dot.outputs['Value'], ramp.inputs['Fac']); Lk.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m

def hair_strands(h, group, length, color=(0.012, 0.008, 0.006), count=60000):
    """Real hair strands growing from the scalp (Cycles renders them as curves)."""
    ps = h.modifiers.new('hair', 'PARTICLE_SYSTEM').particle_system
    s = ps.settings; s.type = 'HAIR'; s.count = count; s.hair_length = length; s.use_advanced_hair = True
    s.emit_from = 'FACE'; s.use_emit_random = True; s.child_type = 'INTERPOLATED'; s.rendered_child_count = 4
    s.root_radius = 0.6; s.tip_radius = 0.2; s.radius_scale = 0.012; s.display_step = s.render_step = 3
    s.roughness_1 = 0.004; s.roughness_endpoint = 0.002; s.child_length = 1.0
    ps.vertex_group_density = group
    hm = bpy.data.materials.new('hair2'); hm.use_nodes = True; N = hm.node_tree.nodes
    N.remove(N['Principled BSDF']); hb = N.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization = 'MELANIN'
    hb.inputs['Melanin'].default_value = 0.95; hb.inputs['Roughness'].default_value = 0.35
    hm.node_tree.links.new(hb.outputs[0], N['Material Output'].inputs['Surface'])
    h.data.materials.append(hm); s.material = len(h.data.materials)

def gym_lights(target):
    sc = bpy.context.scene
    for o in [o for o in sc.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    def light(name, loc, energy, color, size, kind='AREA'):
        d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
        if kind == 'AREA': d.size = size
        else: d.spot_size = math.radians(size); d.spot_blend = 0.6; d.shadow_soft_size = 0.25
        o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light('top', (0.6, -0.9, 3.4), 1600, (1, 0.95, 0.88), 55, 'SPOT')       # gym ceiling spot: carves pecs and abs
    light('key', (2.2, -2.6, 2.0), 160, (1, 0.93, 0.85), 1.5)
    light('rimO', (-2.0, 1.8, 2.2), 700, (1, 0.42, 0.21), 0.8)
    light('rimB', (2.1, 2.0, 1.7), 380, (0.3, 0.79, 0.94), 0.8)
