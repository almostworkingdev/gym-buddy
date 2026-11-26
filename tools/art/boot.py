import os, shutil, bpy
def load_mpfb(src):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ext_root = bpy.utils.user_resource('EXTENSIONS', path='user_default', create=True)
    dest = os.path.join(ext_root, 'mpfb')
    if not os.path.exists(dest):
        shutil.copytree(src, dest)
    bpy.ops.extensions.repo_refresh_all() if hasattr(bpy.ops.extensions, 'repo_refresh_all') else None
    bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
    import importlib
    get = lambda m, k: getattr(importlib.import_module('bl_ext.user_default.mpfb.' + m), k)
    return get
