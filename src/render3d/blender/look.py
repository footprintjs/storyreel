"""Paints, lights and the sky. A paint's glow and how much of it is there are the object's own numbers (its colour's red and
alpha), so one material serves every object of that paint and a frame changes no material.
"""
import math

import bpy
from mathutils import Vector


def linear(colour):
    parts = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in parts)


def _where(nodes, links, paint):
    """Where a point is on its object, seen with the pattern's own turn: degrees, to the left as the front is looked at."""
    where, turned = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeMapping')
    turned.inputs['Rotation'].default_value = (0, math.radians(paint['pattern'].get('turn') or 0), 0)
    links.new(where.outputs['Object'], turned.inputs['Vector'])
    return turned.outputs['Vector']


def _wood(nodes, links, paint, scale):
    """Grain along x: a stretched noise bent by another, with fine lines in it."""
    look = paint['pattern']
    size = (look.get('size') or 1) * scale
    where, spread = _where(nodes, links, paint), nodes.new('ShaderNodeMapping')
    spread.inputs['Scale'].default_value = (0.35 / size, 4.2 / size, 4.2 / size)
    links.new(where, spread.inputs['Vector'])
    grain, lines, mixed, ramp = nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeMix'), nodes.new('ShaderNodeValToRGB')
    grain.inputs['Scale'].default_value, grain.inputs['Detail'].default_value, grain.inputs['Distortion'].default_value = 1.4, 6, 1.1
    fine = nodes.new('ShaderNodeMapping'); fine.inputs['Scale'].default_value = (1.2 / size, 70 / size, 70 / size)
    links.new(where, fine.inputs['Vector']); links.new(fine.outputs['Vector'], lines.inputs['Vector']); lines.inputs['Scale'].default_value, lines.inputs['Detail'].default_value = 1, 3
    links.new(spread.outputs['Vector'], grain.inputs['Vector'])
    mixed.inputs['Factor'].default_value = 0.32
    links.new(grain.outputs[0], mixed.inputs['A']); links.new(lines.outputs[0], mixed.inputs['B'])
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.34, 0.66
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (*linear(look.get('colour') or paint['colour']), 1), (*linear(paint['colour']), 1)
    links.new(mixed.outputs['Result'], ramp.inputs['Fac'])
    return ramp.outputs['Color'], mixed.outputs['Result']


def _speckle(nodes, links, paint, scale):
    where, noise, ramp = _where(nodes, links, paint), nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeValToRGB')
    noise.inputs['Scale'].default_value = 6 / ((paint['pattern'].get('size') or 1) * scale)
    links.new(where, noise.inputs['Vector']); links.new(noise.outputs[0], ramp.inputs['Fac'])
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.45, 0.6
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (*linear(paint['colour']), 1), (*linear(paint['pattern'].get('colour') or paint['colour']), 1)
    return ramp.outputs['Color'], None


def material(name, paint, scale):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    face, own, split = nodes['Principled BSDF'], nodes.new('ShaderNodeObjectInfo'), nodes.new('ShaderNodeSeparateColor')
    colour = (*linear(paint['colour']), 1)
    face.inputs['Base Color'].default_value = colour
    face.inputs['Metallic'].default_value, face.inputs['Roughness'].default_value = paint['metal'], paint['rough']
    face.inputs['Emission Color'].default_value = colour
    links.new(own.outputs['Color'], split.inputs['Color']); links.new(split.outputs['Red'], face.inputs['Emission Strength']); links.new(own.outputs['Alpha'], face.inputs['Alpha'])
    if paint.get('glass'):
        face.inputs['Transmission Weight'].default_value, face.inputs['IOR'].default_value = 1, 1.3
    if paint.get('pattern'):
        pattern = {'wood': _wood, 'speckle': _speckle}.get(paint['pattern']['kind'])
        if pattern:
            paint_out, rough_out = pattern(nodes, links, paint, scale)
            links.new(paint_out, face.inputs['Base Color'])
            if rough_out:
                rough = nodes.new('ShaderNodeMapRange')
                rough.inputs['To Min'].default_value, rough.inputs['To Max'].default_value = max(0.05, paint['rough'] - 0.12), min(1, paint['rough'] + 0.12)
                links.new(rough_out, rough.inputs['Value']); links.new(rough.outputs['Result'], face.inputs['Roughness'])
        elif paint['pattern']['kind'] == 'brushed':
            face.inputs['Anisotropic'].default_value, face.inputs['Anisotropic Rotation'].default_value = 0.7, (paint['pattern'].get('turn') or 0) / 360 % 1
    return made


def light(scene, one, place, scale):
    """Watts are for a scene of metres, so they shrink with the square of the scale and the picture does not change."""
    kind = {'panel': 'AREA', 'bulb': 'POINT', 'spot': 'SPOT', 'sun': 'SUN'}[one['kind']]
    lamp = bpy.data.lights.new('light', kind)
    lamp.color, lamp.energy = linear(one['colour']), one['power'] * (1 if kind == 'SUN' else scale * scale)
    if kind == 'AREA':
        lamp.shape, lamp.size = 'DISK', one['size'] * scale
    elif kind != 'SUN':
        lamp.shadow_soft_size = one['size'] * scale / 2
    if kind == 'SPOT':
        lamp.spot_size, lamp.spot_blend = math.radians(one['cone']), 0.4
    thing = bpy.data.objects.new('light', lamp)
    scene.collection.objects.link(thing)
    at, to = Vector(place(one['at'])), Vector(place(one['to']))
    thing.location = at
    if (to - at).length > 1e-9:
        thing.rotation_euler = (to - at).to_track_quat('-Z', 'Y').to_euler()


def sky(scene, colour):
    scene.world = bpy.data.worlds.new('sky')
    scene.world.use_nodes = True
    behind = scene.world.node_tree.nodes['Background']
    behind.inputs[0].default_value, behind.inputs[1].default_value = (*linear(colour), 1), 1


def bloom(scene, strength):
    """What is very bright spills a little light on the glass of the lens. Left out where this Blender has no such node."""
    try:
        tree = bpy.data.node_groups.new('lens', 'CompositorNodeTree')
        tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        seen, glare, out = tree.nodes.new('CompositorNodeRLayers'), tree.nodes.new('CompositorNodeGlare'), tree.nodes.new('NodeGroupOutput')
        for key, value in (('Type', 'Bloom'), ('Threshold', 1.0), ('Strength', strength), ('Size', 0.35)):
            if key in glare.inputs:
                glare.inputs[key].default_value = value
        tree.links.new(seen.outputs['Image'], glare.inputs['Image']); tree.links.new(glare.outputs['Image'], out.inputs[0])
        scene.compositing_node_group = tree
        return True
    except (AttributeError, RuntimeError, TypeError, KeyError) as why:
        print('NOTE no bloom:', why, flush=True)
        return False
