"""Meshes for the four solids a scene is made of: a block with round edges, an outline turned on a lathe, a flat sheet, and letters.

Every solid of one object goes into one mesh, worked out with numpy, so a circuit board of thousands of parts is one object
and builds in a blink. Ours is y up with +z to the viewer; Blender is z up: `turned_up` is the one place that says so.
"""
import bpy
import numpy as np

AXES = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], dtype=np.float64)   # (x, y, z) -> (x, -z, y)


def turned_up(points):
    return points @ AXES.T


def placed(m, points, normals):
    """The twelve numbers of a place, on points and on normals (which need the inverse turned over)."""
    axes, origin = np.array(m[:9], dtype=np.float64).reshape(3, 3), np.array(m[9:], dtype=np.float64)
    away = normals @ np.linalg.pinv(axes).T
    return points @ axes + origin, away / np.maximum(np.linalg.norm(away, axis=1, keepdims=True), 1e-12)


_blocks = {}


def _block(n):
    """A cube whose edges have n steps: for each corner its sign, its way out, and the faces."""
    if n in _blocks:
        return _blocks[n]
    ways, signs, faces = [], [], []
    if n == 0:
        steps, pull = np.array([-1.0, 1.0]), np.array([0.0, 0.0])
    else:
        run = np.linspace(-1, 0, n + 1)
        steps, pull = np.concatenate([np.full(n + 1, -1.0), np.full(n + 1, 1.0)]), np.concatenate([np.tan(run * np.pi / 4), np.tan(-run[::-1] * np.pi / 4)])
    k = len(steps)
    for axis in range(3):
        for side in (-1, 1):
            u, v = (axis + 1) % 3, (axis + 2) % 3
            base = len(ways) * k * k
            way, sign = np.zeros((k * k, 3)), np.zeros((k * k, 3))
            a, b = np.meshgrid(np.arange(k), np.arange(k), indexing='ij')
            a, b = a.ravel(), b.ravel()
            way[:, axis], way[:, u], way[:, v] = side, pull[a], pull[b]
            sign[:, axis], sign[:, u], sign[:, v] = side, steps[a], steps[b]
            ways.append(way / np.linalg.norm(way, axis=1, keepdims=True)); signs.append(sign)
            i, j = np.meshgrid(np.arange(k - 1), np.arange(k - 1), indexing='ij')
            q = base + i.ravel() * k + j.ravel()
            quad = np.stack([q, q + k, q + k + 1, q + 1], axis=1)
            faces.append(quad if side > 0 else quad[:, ::-1])
    _blocks[n] = (np.concatenate(ways), np.concatenate(signs), np.concatenate(faces))
    return _blocks[n]


def block(s):
    half, r = np.array(s['size'], dtype=np.float64) / 2, float(s['round'])
    whole = r >= half.min() * 0.98
    n = 0 if r <= 0 else 8 if whole and r > 0.2 else 5 if whole else 1 if r < 0.03 else 2 if r < 0.08 else 4
    ways, signs, faces = _block(n)
    # a side that is all round has no flat strip down its middle: faces of no width there draw a line on a glossy ball
    flat = half - r > half * 1e-6
    kept = (np.ptp(signs[faces], axis=1) == 0) | flat
    return signs * (half - r) + ways * r, ways, faces[kept.all(axis=1)]


def turned(s):
    """An outline spun about y. A corner sharper than 40 degrees stays a corner; a gentler one is smooth."""
    line, around = np.array(s['outline'], dtype=np.float64), int(s['sides'])
    way = np.diff(line, axis=0)
    out = np.stack([way[:, 1], -way[:, 0]], axis=1)
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)
    closed = np.allclose(line[0], line[-1])
    angle = np.arange(around) * 2 * np.pi / around
    sin, cos = np.sin(angle), np.cos(angle)
    points, normals, faces, count = [], [], [], len(out)
    for i in range(count):
        ends = []
        for at, other in ((i, i - 1), (i + 1, i + 1)):
            other = other % count if closed else other
            near = out[other] if 0 <= other < count else out[i]
            soft = out[i] + near if np.dot(out[i], near) > 0.76 else out[i]
            ends.append((line[at], soft / np.linalg.norm(soft)))
        base = i * around * 2
        for p, nrm in ends:
            points.append(np.stack([p[0] * sin, np.full(around, p[1]), p[0] * cos], axis=1))
            normals.append(np.stack([nrm[0] * sin, np.full(around, nrm[1]), nrm[0] * cos], axis=1))
        a = np.arange(around); b = (a + 1) % around
        faces.append(np.stack([base + a, base + b, base + around + b, base + around + a], axis=1))
    return np.concatenate(points), np.concatenate(normals), np.concatenate(faces)


def letters(s, fonts):
    """Text as a flat mesh facing +z, its middle line on y = 0; its size is the type's own, as a page measures it."""
    curve = bpy.data.curves.new('letters', 'FONT')
    curve.body, curve.size, curve.align_x, curve.align_y = s['text'], s['size'], {'left': 'LEFT', 'middle': 'CENTER', 'right': 'RIGHT'}[s['align']], 'CENTER'
    if fonts.get(s['font']):
        curve.font = fonts[s['font']]
    thing = bpy.data.objects.new('letters', curve)
    bpy.context.scene.collection.objects.link(thing)
    mesh = thing.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    points = np.zeros(len(mesh.vertices) * 3); mesh.vertices.foreach_get('co', points)
    faces = [list(p.vertices) for p in mesh.polygons]
    bpy.data.objects.remove(thing); bpy.data.curves.remove(curve)
    points = points.reshape(-1, 3)
    return points, np.tile([0.0, 0.0, 1.0], (len(points), 1)), faces


CORNER = 12


def sheet(s):
    """One flat face to +z, its corners rounded."""
    (w, h), r = s['size'], float(s['round'])
    if r > 0:
        turn = np.linspace(0, np.pi / 2, CORNER + 1)
        out = [(sx * (w / 2 - r) + r * np.cos(a + k * np.pi / 2), sy * (h / 2 - r) + r * np.sin(a + k * np.pi / 2), 0.0) for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in turn]
        # corners that meet in the middle of a side are one corner
        out = [p for i, p in enumerate(out) if np.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-9 * (w + h)]
    else:
        out = [(sx * w / 2, sy * h / 2, 0.0) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    return np.array(out, dtype=np.float64), np.tile([0.0, 0.0, 1.0], (len(out), 1)), [list(range(len(out)))]


KINDS = {'block': lambda s, _: block(s), 'turned': lambda s, _: turned(s), 'sheet': lambda s, _: sheet(s), 'letters': letters}


def mesh_of(name, solids, fonts):
    """One mesh of every solid: points and normals in Blender's space, and on a sheet where each point is in its picture."""
    points, normals, faces, spread, base = [], [], [], [], 0
    for s in solids:
        p, n, f = KINDS[s['kind']](s, fonts)
        if not len(p):
            continue
        spread.append(p[:, :2] / np.array(s['size'], dtype=np.float64) + 0.5 if s['kind'] == 'sheet' else np.zeros((len(p), 2)))
        p, n = placed(s['m'], p, n)
        points.append(p); normals.append(n)
        faces.append([[v + base for v in one] for one in f] if isinstance(f, list) else f + base)
        base += len(p)
    mesh = bpy.data.meshes.new(name)
    if not points:
        return mesh
    points, normals = turned_up(np.concatenate(points)), turned_up(np.concatenate(normals))
    if all(isinstance(f, np.ndarray) for f in faces):
        quads = np.concatenate(faces)
        mesh.vertices.add(len(points)); mesh.vertices.foreach_set('co', points.ravel())
        mesh.loops.add(quads.size); mesh.loops.foreach_set('vertex_index', quads.ravel())
        mesh.polygons.add(len(quads)); mesh.polygons.foreach_set('loop_start', np.arange(0, quads.size, 4)); mesh.polygons.foreach_set('loop_total', np.full(len(quads), 4))
    else:
        mesh.from_pydata(points.tolist(), [], [list(map(int, one)) for f in faces for one in f])
    mesh.polygons.foreach_set('use_smooth', np.ones(len(mesh.polygons), dtype=bool))
    mesh.update()
    if any(s['kind'] == 'sheet' for s in solids):
        corner = np.zeros(len(mesh.loops), dtype=np.int32); mesh.loops.foreach_get('vertex_index', corner)
        mesh.uv_layers.new(name='picture').data.foreach_set('uv', np.concatenate(spread)[corner].ravel())
    mesh.normals_split_custom_set_from_vertices(normals.tolist())
    return mesh
