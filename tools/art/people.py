import os
T = None
def build(get, sex):
    HS = get('services.humanservice', 'HumanService'); TS = get('services.targetservice', 'TargetService')
    HOP = get('entities.objectproperties', 'HumanObjectProperties'); LS = get('services.locationservice', 'LocationService')
    root = LS.get_mpfb_data('targets')
    h = HS.create_human()
    vals = [('gender', 1.0), ('age', 0.42), ('muscle', 1.0), ('weight', 0.5), ('proportions', 1.0), ('height', 0.62)] if sex == 'male' else \
           [('gender', 0.0), ('age', 0.4), ('muscle', 0.9), ('weight', 0.48), ('proportions', 1.0), ('height', 0.52)]
    for k, v in vals: HOP.set_value(k, v, entity_reference=h)
    TS.reapply_macro_details(h)
    m = 1.0 if sex == 'male' else 0.45
    extra = [('torso', 'torso-muscle-pectoral-incr', 1.9 * m), ('torso', 'torso-muscle-dorsi-incr', 1.7 * m), ('torso', 'torso-vshape-incr', 1.6 * m), ('torso', 'torso-scale-horiz-incr', 0.35 * m),
             ('measure', 'measure-shoulder-dist-incr', 0.6 * m)]
    for s in 'lr':
        extra += [('arms', f'{s}-upperarm-muscle-incr', 2.0 * m), ('arms', f'{s}-upperarm-shoulder-muscle-incr', 2.0 * m), ('arms', f'{s}-upperarm-scale-horiz-incr', 1.0 * m), ('arms', f'{s}-upperarm-scale-depth-incr', 0.8 * m), ('arms', f'{s}-lowerarm-muscle-incr', 1.4 * m), ('arms', f'{s}-lowerarm-scale-horiz-incr', 0.5 * m),
                  ('legs', f'{s}-upperleg-muscle-incr', 1.6 * max(m, 0.6)), ('legs', f'{s}-lowerleg-muscle-incr', 1.2 * max(m, 0.6))]
    if sex == 'female': extra += [('buttocks', 'buttocks-volume-incr', 0.6)]
    for folder, name, w in extra:
        p = os.path.join(root, folder, name + '.target.gz')
        if not os.path.exists(p): print('MISSING', name); continue
        TS.load_target(h, p, weight=min(w, 1.0))
        k = h.data.shape_keys.key_blocks.get(name)
        if k and w > 1.0: k.slider_max = 3.0; k.value = w   # MakeHuman caps sliders at 1; push past for a bodybuilder look
    rig = HS.add_builtin_rig(h, 'default')
    return h, rig
