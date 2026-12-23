"""What bends: a skin that follows its bones, the fur on it, and a cloth. The job gives a skin once, and for each frame how far
each of its bones has gone; a cloth's points are given as they are. Nothing is decided here but how many hairs a quality draws.
"""
import bpy
import numpy as np

import look
from shapes import turned_up

# how much of the fur each quality draws, and how much wider each hair is to cover as well; and the most hairs of one skin
HAIRS = {'draft': (0.3, 1.7), 'good': (0.65, 1.2), 'best': (1.0, 1.0)}
MOST_HAIRS, STEPS = 500_000, 6


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def _mesh(name, points, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(points)); mesh.loops.add(faces.size); mesh.loops.foreach_set('vertex_index', faces.ravel())
    mesh.polygons.add(len(faces)); mesh.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4)); mesh.polygons.foreach_set('loop_total', np.full(len(faces), 4))
    mesh.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
    # WHY: this works out its edges. A cloth that is not there in the first frame drawn is smoothed before it was ever posed, and Blender dies of one without
    mesh.update()
    return mesh


def _told(mesh, name, values, kind='FLOAT_COLOR', of='POINT'):
    """Four numbers a point (or a hair) that a material reads by name."""
    full = np.ones((len(values), 4), dtype=np.float32)
    full[:, :values.shape[1]] = values
    mesh.attributes.new(name, kind, of).data.foreach_set('color', full.ravel())


class Skin:
    """One surface: where its points are when made, and the shares of its bones and its paints in each."""

    def __init__(self, scene, name, solid, paints, scale, quality, hole=None):
        self.scale = scale
        self.points, self.faces = np.array(solid['points']).reshape(-1, 3), np.array(solid['faces'], dtype=np.int64).reshape(-1, 4)
        count = len(self.points)
        self.of, self.share = np.array(solid['carried']['of']).reshape(count, -1), np.array(solid['carried']['share']).reshape(count, -1)
        of, share, own = np.array(solid['painted']['of']).reshape(count, -1), np.array(solid['painted']['share']).reshape(count, -1), [paints[n] for n in solid['paints']]
        blend = lambda rows: (np.array(rows, dtype=np.float64)[of] * share[..., None]).sum(1)   # noqa: E731
        colour, feel = blend([look.linear(p['colour']) for p in own]), blend([(p['rough'], p['metal'], p.get('soft') or 0) for p in own])
        self.mesh = _mesh(name, self.points, self.faces)
        _told(self.mesh, 'colour', colour); _told(self.mesh, 'feel', feel)
        for told in ('fuzz', 'glow'):
            _told(self.mesh, told, blend([[p.get(told) or 0] * 3 for p in own]))
        made, dials = look.skin_material(name, scale, hole, paints)
        self.mesh.materials.append(made)
        self.things = [bpy.data.objects.new(name, self.mesh)]
        self.fur, self.dials = Fur(name, self, solid['fur'], own, blend, colour, quality) if solid.get('fur') else None, [dials]
        if self.fur:
            made, dials = look.fur_material(name, hole, paints)
            self.fur.hairs.materials.append(made)
            self.things.append(bpy.data.objects.new(f'{name} fur', self.fur.hairs)); self.dials.append(dials)
        for thing in self.things:
            scene.collection.objects.link(thing)

    def bent(self, points, gone):
        """Points of the skin as it was made, gone with their bones: each bone's twelve numbers by its share."""
        place = (gone.reshape(-1, 12)[self.of] * self.share[..., None]).sum(1)
        return place[:, 0:3] * points[:, :1] + place[:, 3:6] * points[:, 1:2] + place[:, 6:9] * points[:, 2:3] + place[:, 9:12]

    def facing(self, points):
        a, b, c, d = (points[self.faces[:, i]] for i in range(4))
        way, out = np.cross(c - a, d - b), np.zeros_like(points)
        for i in range(4):
            for r in range(3):
                out[:, r] += np.bincount(self.faces[:, i], way[:, r], len(points))
        return unit(out)

    def pose(self, numbers):
        gone = np.array(numbers, dtype=np.float64)
        points = self.bent(self.points, gone)
        self.mesh.vertices.foreach_set('co', (turned_up(points) * self.scale).astype(np.float32).ravel())
        self.mesh.update()
        if self.fur:
            self.fur.pose(points, gone)


class Fur:
    """Hairs with their roots on a skin, spread by its area; each leans the way the fur lies there, and into its tuft."""

    def __init__(self, name, skin, fur, paints, blend, colour, quality):
        self.skin = skin
        rng, (share, wider) = np.random.default_rng(7), HAIRS[quality]
        long, own = np.array(fur['long']), [p.get('fur') or {'long': 0, 'full': 0, 'thick': 0, 'lie': 0.5, 'wild': 0, 'curl': 0} for p in paints]
        self.lay = np.array(fur['lay']).reshape(-1, 3)
        many = blend([(8 * f['full'] / (f['thick'] * f['long']) if f['long'] else 0, f['thick'], f['lie']) for f in own])
        ways = blend([(f['wild'], f['curl'], 0) for f in own])
        a, b, c, d = (skin.points[skin.faces[:, i]] for i in range(4))
        want = np.linalg.norm(np.cross(c - a, d - b), axis=1) / 2 * many[skin.faces, 0].mean(1) * (long[skin.faces].mean(1) > 0) * share
        if want.sum() > MOST_HAIRS:
            print(f'NOTE {name}: {MOST_HAIRS} hairs are drawn of {want.sum():.0f}, thicker ones or less `full` need fewer', flush=True)
            want *= MOST_HAIRS / want.sum()
        self.face = np.repeat(np.arange(len(want)), np.floor(want + rng.random(len(want))).astype(int))
        n = self.n = len(self.face)
        u, v = rng.random(n), rng.random(n)
        self.weight = np.stack([(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v], 1)
        root, wild = self.at_roots(skin.points), self.at_roots(ways[:, 0])
        self.long = self.at_roots(long) * (1 + (rng.random(n) - 0.6) * (0.3 + wild))
        self.lean = np.radians(np.clip(12 + self.at_roots(many[:, 2]) * 62 + rng.normal(0, 1, n) * (4 + 18 * wild), 4, 84))
        self.aside, self.curl, self.phase = np.radians(rng.normal(0, 1, n) * (6 + 30 * wild)), self.at_roots(ways[:, 1]), rng.random(n) * 2 * np.pi
        # tufts: hairs that share a patch of about a third of their length lean together. Its edges wander, or the fur looks knitted
        size = np.maximum(self.long.mean() * 0.42, 1e-9)
        wander = np.stack([np.sin(root[:, 1] / size * 0.9 + 1), np.sin(root[:, 2] / size * 1.1 + 2), np.sin(root[:, 0] / size * 0.8)], 1) * 0.8 + rng.normal(0, 0.3, (n, 3))
        _, tuft = np.unique(np.floor(root / size + wander).astype(np.int64), axis=0, return_inverse=True)
        self.tuft, self.tufts, self.pull = tuft.ravel(), np.maximum(np.bincount(tuft.ravel()), 1), np.minimum(size * 1.1, self.long * 0.5)[:, None]
        self.gathers = (0.35 + 0.4 * rng.random(len(self.tufts)))[self.tuft]
        self.hairs = bpy.data.hair_curves.new(f'{name} fur')
        if n:
            self.hairs.add_curves([STEPS] * n)
        self.along = np.linspace(0, 1, STEPS)
        thin = self.at_roots(many[:, 1])[:, None] * (0.94 * (1 - self.along) ** 0.8 + 0.06)[None] / 2 * wider
        self.thin = thin
        tint = np.clip(self.at_roots(colour) * (0.82 + 0.36 * rng.random((n, 1))), 0, 1)
        _told(self.hairs, 'colour', tint, of='CURVE'); _told(self.hairs, 'glow', self.at_roots(blend([[p['glow']] * 3 for p in paints])), of='CURVE')
        self.sized = None

    def at_roots(self, values):
        weight = self.weight[..., None] if values.ndim > 1 else self.weight
        return (values[self.skin.faces[self.face]] * weight).sum(1)

    def pose(self, points, gone):
        if not self.n:
            return
        skin, k = self.skin, self.along
        ahead = skin.bent(skin.points + self.lay * 0.5, gone) - points
        out, lay = unit(self.at_roots(skin.facing(points))), self.at_roots(ahead)
        grown = np.linalg.norm(lay, axis=1, keepdims=True) * 2   # how much bigger the skin is here than when it was made
        lay = unit(lay - (lay * out).sum(1, keepdims=True) * out)
        across = np.cross(out, lay)
        way = lay * np.cos(self.aside)[:, None] + across * np.sin(self.aside)[:, None]
        line, step = np.zeros((self.n, STEPS, 3)), self.long[:, None] * grown / (STEPS - 1)
        line[:, 0] = self.at_roots(points) - out * step * 0.3
        for i in range(1, STEPS):
            lean = np.minimum(self.lean * (0.55 + 0.8 * k[i]), 1.5)[:, None]
            turn = (self.phase + k[i] * 7)[:, None]
            curl = (way * np.cos(turn) + across * np.sin(turn)) * self.curl[:, None] * 0.9
            line[:, i] = line[:, i - 1] + unit(out * np.cos(lean) + way * np.sin(lean) + curl) * step
        tips = np.stack([np.bincount(self.tuft, line[:, -1, r]) for r in range(3)], 1) / self.tufts[:, None]
        pull = tips[self.tuft] - line[:, -1]
        pull *= np.minimum(1, self.pull * grown / np.maximum(np.linalg.norm(pull, axis=1, keepdims=True), 1e-12)) * self.gathers[:, None]
        line += pull[:, None, :] * (k[None, :, None] ** 2)
        self.hairs.attributes['position'].data.foreach_set('vector', (turned_up(line.reshape(-1, 3)) * skin.scale).astype(np.float32).ravel())
        if self.sized is None or abs(self.sized - grown.mean()) > 1e-6:
            self.sized = grown.mean()
            if 'radius' not in self.hairs.attributes:
                self.hairs.attributes.new('radius', 'FLOAT', 'POINT')
            self.hairs.attributes['radius'].data.foreach_set('value', (self.thin * grown * skin.scale).astype(np.float32).ravel())
        self.hairs.update_tag()


def _through(n):
    """What makes of n points in a row those whose smooth line goes through them: a smoothed line is a sixth of each neighbour and
    two thirds of the point itself, and its ends are where they are."""
    line = np.eye(n)
    for i in range(1, n - 1):
        line[i, i - 1:i + 2] = 1 / 6, 2 / 3, 1 / 6
    return np.linalg.inv(line)


class Cloth:
    """A sheet whose points a frame gives. Drawn smooth between them, and as thick as it is said to be. The smooth sheet goes
    through the points, after Halstead and others, "Efficient, Fair Interpolation using Catmull-Clark Surfaces" (1993). WHY: it
    would else cut the corner at every fold, and the edge of a table comes out of a thin cloth."""

    def __init__(self, scene, name, solid, paint, scale, hole=None, paints=None):
        self.scale = scale
        across, down, (wide, high) = solid['across'], solid['down'], solid['size']
        i, j = np.meshgrid(np.arange(across - 1), np.arange(down - 1))
        at = (j * across + i).ravel()
        self.mesh = _mesh(name, np.zeros((across * down, 3)), np.stack([at + across, at + across + 1, at + 1, at], 1))
        x, y = np.meshgrid((np.arange(across) / (across - 1) - 0.5) * wide, (0.5 - np.arange(down) / (down - 1)) * high)
        _told(self.mesh, 'flat', turned_up(np.stack([x.ravel(), y.ravel(), np.zeros(across * down)], 1)))
        made, dials = look.material(name, {**paint, 'bends': True}, scale, hole, paints)
        self.mesh.materials.append(made)
        thing = bpy.data.objects.new(name, self.mesh)
        scene.collection.objects.link(thing)
        smooth, body = thing.modifiers.new('smooth', 'SUBSURF'), thing.modifiers.new('body', 'SOLIDIFY')
        smooth.levels = smooth.render_levels = 2
        smooth.boundary_smooth = 'PRESERVE_CORNERS'
        self.over, self.up = _through(across), _through(down)
        body.offset, self.body, self.wide, self.high, self.thick, self.across = 0, body, wide, high, solid['thick'], across
        self.things, self.dials = [thing], [dials]

    def pose(self, numbers):
        points = np.array(numbers, dtype=np.float64).reshape(-1, 3)
        rows = points.reshape(-1, self.across, 3)
        # as thick in the scene as it is big there, and nothing at all when it is shut to a line
        long = lambda line: np.linalg.norm(np.diff(line, axis=0), axis=1).sum()   # noqa: E731
        self.body.thickness = self.thick * min(long(rows[0]) / self.wide, long(rows[:, 0]) / self.high) * self.scale
        points = np.einsum('ij,jkr,lk->ilr', self.up, rows, self.over).reshape(-1, 3)
        self.mesh.vertices.foreach_set('co', (turned_up(points) * self.scale).astype(np.float32).ravel())
        self.mesh.update()
