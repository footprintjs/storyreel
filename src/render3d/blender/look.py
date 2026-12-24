"""Paints, lights and the sky. A paint's glow and how much of it is there are the object's own numbers (its colour's red and
alpha), so one material serves every object of that paint and a frame changes none of it. An object that shows a picture or
has a hole in it has a material of its own, and what a frame changes there is told by its `Dials`.
"""
import math

import bpy
from mathutils import Vector


def linear(colour):
    parts = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in parts)


def _where(nodes, links, paint):
    """Where a point is on its object, seen with the pattern's own turn: degrees, to the left as the front is looked at. On a
    cloth, where it was when the cloth lay flat: a pattern goes with it."""
    turned = nodes.new('ShaderNodeMapping')
    turned.inputs['Rotation'].default_value = (0, math.radians(paint['pattern'].get('turn') or 0), 0)
    links.new(_by_point(nodes, 'flat').outputs['Vector'] if paint.get('bends') else nodes.new('ShaderNodeTexCoord').outputs['Object'], turned.inputs['Vector'])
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


class Dials:
    """What a frame may change in an object's own material: the picture on it, and the hole in it."""

    def __init__(self):
        self.image = self.centre = self.inner = self.outer = self.glow = None

    def show(self, image):
        if self.image is not None and self.image.image != image:
            self.image.image = image

    def open(self, at, r, wide, glow):
        """A ball of nothing at `at`, `r` in Blender's units, its rim as wide as `wide`; a radius below nothing closes it."""
        self.centre.default_value, self.inner.default_value, self.outer.default_value, self.glow.default_value = at, r, r + wide, glow


def _maths(nodes, links, does, *given):
    node = nodes.new('ShaderNodeMath')
    node.operation = does
    for socket, one in zip(node.inputs, given):
        _feed(links, one, socket)
    return node.outputs[0]


def _feed(links, one, socket):
    """Into a socket: what another node gives, or a plain value."""
    if isinstance(one, bpy.types.NodeSocket):
        links.new(one, socket)
    else:
        socket.default_value = one


def _between(nodes, links, share, a, b):
    """Colour `a` where `share` is 0, `b` where it is 1."""
    node = nodes.new('ShaderNodeMix')
    node.data_type = 'RGBA'
    first, second = [next(s for s in node.inputs if s.name == n and s.type == 'RGBA') for n in 'AB']
    _feed(links, share, node.inputs['Factor']); _feed(links, a, first); _feed(links, b, second)
    return next(s for s in node.outputs if s.type == 'RGBA')


def _picture(nodes, links, dials, under):
    """The picture over the paint's own colour, which is what shows where the picture is clear."""
    dials.image = nodes.new('ShaderNodeTexImage')
    dials.image.extension = 'EXTEND'
    return _between(nodes, links, dials.image.outputs['Alpha'], under, dials.image.outputs['Color'])


def _hole(nodes, links, dials, edge, face):
    """Nothing within the hole, and the rim's paint around it: worked out from how far a point of the scene is from its middle."""
    place, far = nodes.new('ShaderNodeNewGeometry'), nodes.new('ShaderNodeVectorMath')
    far.operation = 'DISTANCE'
    links.new(place.outputs['Position'], far.inputs[0])
    there, past = (_maths(nodes, links, 'GREATER_THAN', far.outputs['Value'], -1.0) for _ in range(2))
    own = {name: _source(face.inputs[name]) for name in ('Base Color', 'Emission Color', 'Emission Strength', 'Alpha')}
    colour = (*linear(edge['colour']), 1) if edge else None
    for name in ('Base Color', 'Emission Color'):
        if edge:
            _feed(links, _between(nodes, links, past, colour, own[name]), face.inputs[name])
    # the rim's glow where it is not past it, the object's own beyond
    rim = _maths(nodes, links, 'SUBTRACT', 1.0, past)
    lit = _maths(nodes, links, 'MULTIPLY', rim, 0.0)
    _feed(links, _maths(nodes, links, 'ADD', lit, _maths(nodes, links, 'MULTIPLY', past, own['Emission Strength'])), face.inputs['Emission Strength'])
    _feed(links, _maths(nodes, links, 'MULTIPLY', there, own['Alpha']), face.inputs['Alpha'])
    dials.centre, dials.inner, dials.outer, dials.glow = far.inputs[1], there.node.inputs[1], past.node.inputs[1], lit.node.inputs[1]


def _source(socket):
    """What feeds a socket now, so something can be put between."""
    return socket.links[0].from_socket if socket.is_linked else tuple(socket.default_value) if hasattr(socket.default_value, '__len__') else socket.default_value


def material(name, paint, scale, hole=None, paints=None):
    """A paint as a material. With a picture in the paint, or a `hole` ({edge}, a paint's name or none), it is one object's own:
    then what a frame changes in it is in the Dials given beside it."""
    made, dials = bpy.data.materials.new(name), Dials()
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    face, own, split = nodes['Principled BSDF'], nodes.new('ShaderNodeObjectInfo'), nodes.new('ShaderNodeSeparateColor')
    colour = (*linear(paint['colour']), 1)
    face.inputs['Base Color'].default_value = colour
    face.inputs['Metallic'].default_value, face.inputs['Roughness'].default_value = paint['metal'], paint['rough']
    face.inputs['Emission Color'].default_value = colour
    links.new(own.outputs['Color'], split.inputs['Color']); links.new(split.outputs['Red'], face.inputs['Emission Strength']); links.new(own.outputs['Alpha'], face.inputs['Alpha'])
    if paint.get('soft'):
        _soft(face, scale, paint['soft'])
    if paint.get('fuzz'):
        face.inputs['Sheen Weight'].default_value, face.inputs['Sheen Roughness'].default_value = paint['fuzz'], 0.4
        face.inputs['Sheen Tint'].default_value = colour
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
    if paint.get('picture'):
        seen = _picture(nodes, links, dials, colour)
        links.new(seen, face.inputs['Base Color']); links.new(seen, face.inputs['Emission Color'])
    if hole:
        _hole(nodes, links, dials, (paints or {}).get(hole['edge']), face)
    return made, dials


def _soft(face, scale, weight=None):
    """Light goes in and comes out near by, red the furthest, as it does in skin."""
    if weight is not None:
        face.inputs['Subsurface Weight'].default_value = weight
    face.inputs['Subsurface Radius'].default_value, face.inputs['Subsurface Scale'].default_value = (1, 0.35, 0.2), 0.03


def _by_point(nodes, name):
    told = nodes.new('ShaderNodeAttribute')
    told.attribute_name = name
    return told


def skin_material(name, scale, hole=None, paints=None):
    """A skin's: its paints run into one another, so each point says its own colour and how light takes to it (soft.py)."""
    made, dials = bpy.data.materials.new(name), Dials()
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    face, own, split = nodes['Principled BSDF'], nodes.new('ShaderNodeObjectInfo'), nodes.new('ShaderNodeSeparateColor')
    colour, feel = _by_point(nodes, 'colour'), _by_point(nodes, 'feel')
    for name in ('Base Color', 'Sheen Tint', 'Emission Color'):
        links.new(colour.outputs['Color'], face.inputs[name])
    links.new(own.outputs['Alpha'], face.inputs['Alpha'])
    links.new(feel.outputs['Color'], split.inputs['Color'])
    links.new(split.outputs['Red'], face.inputs['Roughness']); links.new(split.outputs['Green'], face.inputs['Metallic']); links.new(split.outputs['Blue'], face.inputs['Subsurface Weight'])
    links.new(_by_point(nodes, 'fuzz').outputs['Fac'], face.inputs['Sheen Weight']); links.new(_by_point(nodes, 'glow').outputs['Fac'], face.inputs['Emission Strength'])
    _soft(face, scale)
    if hole:
        _hole(nodes, links, dials, paints.get(hole['edge']), face)
    return made, dials


def fur_material(name, hole=None, paints=None):
    """Each hair says its colour; it is darker at the root, where less light comes."""
    made, dials = bpy.data.materials.new(f'{name} fur'), Dials()
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    face, hair, along, tinted = nodes['Principled BSDF'], nodes.new('ShaderNodeHairInfo'), nodes.new('ShaderNodeMapRange'), nodes.new('ShaderNodeVectorMath')
    own = nodes.new('ShaderNodeObjectInfo')
    along.inputs['To Min'].default_value, along.inputs['To Max'].default_value, tinted.operation = 0.5, 1.1, 'SCALE'
    links.new(hair.outputs['Intercept'], along.inputs['Value']); links.new(_by_point(nodes, 'colour').outputs['Color'], tinted.inputs[0])
    links.new(along.outputs['Result'], tinted.inputs['Scale']); links.new(own.outputs['Alpha'], face.inputs['Alpha'])
    for name in ('Base Color', 'Emission Color'):
        links.new(tinted.outputs[0], face.inputs[name])
    links.new(_by_point(nodes, 'glow').outputs['Fac'], face.inputs['Emission Strength'])
    face.inputs['Roughness'].default_value, face.inputs['Specular IOR Level'].default_value, face.inputs['Sheen Weight'].default_value = 0.6, 0.35, 0.2
    if hole:
        _hole(nodes, links, dials, paints.get(hole['edge']), face)
    return made, dials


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
    if not one.get('shadow', True):
        lamp.use_shadow = False
        # the path tracer had a switch of its own in older versions
        if hasattr(getattr(lamp, 'cycles', None), 'cast_shadow'):
            lamp.cycles.cast_shadow = False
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
