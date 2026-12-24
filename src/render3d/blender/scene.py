"""Draws frames of a planned scene with Blender: `blender -b --factory-startup -P scene.py -- job.json`.

The job says what the shapes are, how they are painted and lit, and for each frame where everything is. Nothing is decided
here. A frame is written whole or not at all (a part file, then renamed) and named on a line of its own as it lands.
"""
import json
import math
import os
import sys
import time

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True   # nothing is written beside an installed package
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import look  # noqa: E402
import shapes  # noqa: E402
import soft  # noqa: E402

job = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
scale, scene = job['scale'], None
AXES = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def place(p):
    return (p[0] * scale, -p[2] * scale, p[1] * scale)


def matrix(m):
    """Our twelve numbers as Blender's matrix: the mesh is in Blender's axes already, so the turn is seen from there."""
    ours = Matrix(((m[0], m[3], m[6], m[9]), (m[1], m[4], m[7], m[10]), (m[2], m[5], m[8], m[11]), (0, 0, 0, 1)))
    return Matrix.Scale(scale, 4) @ AXES @ ours @ AXES.inverted()


def setting_up():
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    q = job['quality']
    if q['engine'] == 'traced':
        scene.render.engine = 'CYCLES'
        use = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
            try:
                use.compute_device_type = kind
            except TypeError:
                continue
            use.get_devices()
            if any(d.type == kind for d in use.devices):
                for d in use.devices:
                    d.use = d.type == kind
                scene.cycles.device = 'GPU'
                break
        scene.cycles.samples, scene.cycles.use_denoising, scene.render.use_persistent_data = q['samples'], True, True
        scene.cycles.seed = 0
    else:
        scene.render.engine = next(e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items if 'EEVEE' in e.identifier)
        scene.eevee.taa_render_samples = q['samples']
        if hasattr(scene.eevee, 'use_raytracing'):
            scene.eevee.use_raytracing = True
        if hasattr(scene.eevee, 'use_shadow_jitter_viewport'):
            scene.eevee.shadow_ray_count, scene.eevee.shadow_step_count = 2, 6
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = *job['size'], 100
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGB'
    r.dither_intensity = 0
    r.hair_type = 'STRIP'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = job['bright']


def building():
    fonts = {kind: bpy.data.fonts.load(path) for kind, path in job['fonts'].items() if path}
    paints, things, dials, bends = {}, {}, {}, {}
    for o in job['objects']:
        first = o['solids'][0]
        if first['kind'] in ('skin', 'cloth'):
            own = soft.Skin(scene, o['name'], first, job['paints'], scale, job['quality']['name'], o.get('hole')) if first['kind'] == 'skin' else soft.Cloth(scene, o['name'], first, job['paints'][o['paint']], scale, o.get('hole'), job['paints'])
            bends[o['name']], dials[o['name']] = own, own.dials
            continue
        mesh, paint = shapes.mesh_of(o['name'], o['solids'], fonts), job['paints'][o['paint']]
        if paint.get('picture') or o.get('hole'):
            made, own = look.material(o['name'], paint, scale, o.get('hole'), job['paints'])
            dials[o['name']] = [own]
        else:
            if o['paint'] not in paints:
                paints[o['paint']], _ = look.material(o['paint'], paint, scale)
            made = paints[o['paint']]
        mesh.materials.append(made)
        things[o['name']] = bpy.data.objects.new(o['name'], mesh)
        scene.collection.objects.link(things[o['name']])
    for one in job['lights']:
        look.light(scene, one, place, scale)
    look.sky(scene, job['sky'])
    if job['bloom'] > 0:
        look.bloom(scene, job['bloom'])
    lens = bpy.data.cameras.new('camera')
    camera = bpy.data.objects.new('camera', lens)
    scene.collection.objects.link(camera)
    scene.camera = camera
    lens.sensor_fit, lens.sensor_height = 'VERTICAL', 24
    lens.clip_end = 1000
    return things, camera, {o['name']: job['paints'][o['paint']] for o in job['objects']}, dials, bends


images = {}


def surfaces(frame, dials):
    """The pictures and the holes of one frame. A picture is read when it is first shown and let go when nothing shows it."""
    for name, own in ((name, own) for name, all_of in dials.items() for own in all_of):
        key, hole = frame['pictured'].get(name), frame['holes'].get(name)
        if key is not None:
            if key not in images:
                images[key] = bpy.data.images.load(job['pictures'][key])
                images[key].colorspace_settings.name = 'sRGB'
            own.show(images[key])
        if own.centre is not None:
            if hole:
                own.open(place(hole['at']), hole['r'] * scale, hole['wide'] * scale, hole['glow'])
            else:
                own.open((0, 0, 0), -1, 0, 0)
    for key in [k for k, image in images.items() if image.users == 0]:
        bpy.data.images.remove(images.pop(key))


def bending(frame, bends, painted, last):
    """A skin's bones and a cloth's points, as this frame has them."""
    for name, own in bends.items():
        numbers, show = frame['at'].get(name), frame['shown'].get(name, 1)
        for thing in own.things:
            thing.hide_render = numbers is None or show <= 0
            thing.color = (frame['lit'].get(name, painted[name]['glow']), 0, 0, show * painted[name]['show'])
        if numbers is not None and last.get(name) != numbers:
            own.pose(numbers)
            last[name] = numbers


def pose(frame, things, camera, painted, last):
    for name, thing in things.items():
        m, show = frame['at'].get(name), frame['shown'].get(name, 1)
        thing.hide_render = m is None or show <= 0
        if thing.hide_render:
            continue
        if last.get(name) != m:
            thing.matrix_world = matrix(m)
            last[name] = m
        glow = frame['lit'].get(name, painted[name]['glow'])
        thing.color = (glow, 0, 0, show * painted[name]['show'])
    c, lens = frame['camera'], camera.data
    eye, to = Vector(place(frame['eye'])), Vector(place(c['target']))
    camera.location, camera.rotation_euler = eye, (to - eye).to_track_quat('-Z', 'Y').to_euler()
    lens.lens = c['focal'] * 24
    # a scene with a very wide floor is drawn small, and what is looked at from close by is nearer than a centimetre there
    lens.clip_start = frame['near'] * scale if frame.get('near') else min(0.01, (to - eye).length / 20)
    lens.shift_x, lens.shift_y = -c['shift'][0] * job['size'][0] / job['size'][1], -c['shift'][1]
    lens.dof.use_dof = c['aperture'] > 0
    if lens.dof.use_dof:
        lens.dof.focus_distance = c['focus'] * scale
        lens.dof.aperture_fstop = max(0.01, lens.lens / 1000 / (2 * c['aperture'] * scale))


started = time.time()
setting_up()
things, camera, painted, dials, bends = building()
print(f'BUILT {len(things) + len(bends)} objects in {time.time() - started:.1f}s', flush=True)
last = {}
for frame in job['frames']:
    began = time.time()
    pose(frame, things, camera, painted, last)
    bending(frame, bends, painted, last)
    surfaces(frame, dials)
    done = os.path.join(job['dir'], frame['key'] + '.png')
    # saved by us, not by the render: Blender reads {…} in an output path as something to fill in, and a folder may be called that
    part = done[:-4] + '.part.png'
    bpy.ops.render.render()
    bpy.data.images['Render Result'].save_render(part, scene=scene)
    os.replace(part, done)
    print(f'FRAME {frame["key"]} {time.time() - began:.2f}', flush=True)
