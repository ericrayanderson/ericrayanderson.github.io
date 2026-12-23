"""Extract roof planes, wall lines and heights from the CT GIS Office 2023
building survey (CC0). The game uses metre-scale, local coordinates.
"""

import struct
from functools import lru_cache
import json
import numpy as np
from scipy.spatial.transform import Rotation
from shapely import box, union_all, prepare
from shapely.geometry import Polygon
from groton import CX, CY, DX, DY, cached, ROOT

URL = "https://tiles.arcgis.com/tiles/3FL1kr7L4LvwA2Kb/arcgis/rest/services/CT_3D_Buildings/SceneServer/layers/0"
R = 6378137


def position(points):
    lon = np.rad2deg(points[:, 0] / R)
    lat = np.rad2deg(np.arctan(np.sinh(points[:, 1] / R)))
    return np.column_stack(((lon - CX) * DX, (CY - lat) * DY, points[:, 2]))


@lru_cache(None)
def page(i):
    raw = cached("ct3d-nodes-%s.json" % i, URL + "/nodepages/" + str(i), {"f": "json"})
    return json.loads(raw)["nodes"]


def node(i):
    return page(i // 64)[i % 64]


def leaves(region):
    stack = [0]
    while stack:
        n = node(stack.pop())
        obb = n["obb"]
        size = np.abs(Rotation.from_quat(obb["quaternion"]).as_matrix()) @ obb["halfSize"]
        lower, upper = position(np.array([obb["center"] - size, obb["center"] + size]))
        if not region.intersects(box(lower[0], upper[1], upper[0], lower[1])):
            continue
        if n.get("children"):
            stack.extend(n["children"])
        else:
            yield n


def features(n):
    geo = n["mesh"]["geometry"]
    key = geo["resource"]
    raw = cached("ct3d-%s.bin" % key, URL + "/nodes/%s/geometries/0" % key)
    nv, nf = struct.unpack_from("<II", raw)
    if nv != geo["vertexCount"] or nv % 3 or 8 + nv * 36 + nf * 16 != len(raw):
        raise ValueError(f"unexpected geometry in node {key}")
    v = np.frombuffer(raw, dtype="<f4", count=nv * 3, offset=8).reshape(-1, 3)
    p = position(v.astype(np.float64) + n["obb"]["center"])
    ids = np.frombuffer(raw, dtype="<u8", count=nf, offset=8 + nv * 36)
    ranges = np.frombuffer(raw, dtype="<u4", count=nf * 2, offset=8 + nv * 36 + nf * 8).reshape(
        -1, 2
    )
    for i, (a, b) in enumerate(ranges):
        points = p[int(a) * 3 : (int(b) + 1) * 3]
        if len(points):
            yield int(ids[i]), points


def extract(region, verbose=False):
    prepare(region)
    result = {}
    for n in leaves(region):
        if verbose:
            print(
                "tile",
                n["index"],
                n["mesh"]["geometry"]["resource"],
                n["mesh"]["geometry"]["featureCount"],
            )
        for i, points in features(n):
            x, z, _ = np.min(points, axis=0)
            u, w, _ = np.max(points, axis=0)
            if region.intersects(box(x, z, u, w)):
                result[i] = points
    return result


# Cover both banks, High Street's approaches and the former industrial
# buildings along Water Street. Other districts use lighter cottage models.
CENTRE = union_all(
    [
        box(2920, -4318, 3140, -4152),
        box(3020, -4335, 3194, -4054),
        box(3105, -4386, 3593, -4185),
        box(3210, -4312, 3484, -4138),
        box(3019, -4236, 3192, -3956),
    ]
)


def normals(points):
    faces = points.reshape(-1, 3, 3)
    n = np.cross(faces[:, 1] - faces[:, 0], faces[:, 2] - faces[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return faces, n


def footprint(points):
    from shapely.geometry.polygon import orient

    faces, n = normals(points)
    # In the easterly, southerly, elevation frame, floor triangles face up.
    flat = [Polygon(p[:, :2]) for p in faces[n[:, 2] > 0.85]]
    area = union_all(flat).buffer(0.037).buffer(-0.037)
    if area.is_empty or area.area < 0.78 * Polygon(points[:, :2]).convex_hull.area:
        area = (
            union_all([Polygon(p[:, :2]) for p in faces[abs(n[:, 2]) > 0.015]])
            .buffer(0.037)
            .buffer(-0.037)
        )
    if area.geom_type == "MultiPolygon":
        area = max(area.geoms, key=lambda g: g.area)
    if area.is_empty:
        return area
    return orient(area.simplify(0.132), sign=-1)


def fit(i, q):
    # The TIGER vehicle centreline takes priority over a few tight corners.
    # Taper on the wharf side only, leaving the facades facing Main in place.
    q = q.copy()
    x, z = q[:, :2].T
    if i == 1556689:
        x -= np.clip((x - 3272) / 10, 0, 1.1) * 2.281
    elif i == 1553800:
        x += np.clip((3295 - x) / 9, 0, 1.1) * 1.591
    elif i == 1553938:
        z += np.clip((-z - 4211) / 11, 0, 1.0) * 4.33
    elif i == 1553940:
        x += 0.89
    elif i == 1553852:
        x -= 0.352
        z += 1.269
    elif i == 1553854:
        x += 0.245
        z -= 1.103
    elif i == 1554177:
        x -= 1.722
    elif i == 1553851:
        x -= 1.112
    elif i == 1556776:
        x += 0.595
    elif i == 1553794:
        z -= 0.81
    return q


def facades(p, q):
    rows = []
    coords = np.array(p.exterior.coords)
    for a, b in zip(coords[:-1], coords[1:]):
        u = b - a
        length = np.linalg.norm(u)
        if length < 0.073:
            continue
        u = u / length
        front = np.array([-u[1], u[0]])
        dif = q[:, :2] - a
        t = dif @ u
        ids = (abs(dif @ front) < 0.18) & (t >= -0.135) & (t <= length + 0.135) & (q[:, 2] > 1.2)
        samples = q[ids, :]
        if len(samples):
            # The lower of the two eaves defines the window headroom.
            peaks = []
            for end in [0, length]:
                edge = q[ids & (abs(t - end) < 0.48), 2]
                if len(edge):
                    peaks.append(max(edge))
            top = min(peaks) if peaks else np.quantile(samples[:, 2], 0.32)
            top = min(top, np.quantile(samples[:, 2], 0.63))
        else:
            top = np.quantile(q[:, 2], 0.57)
        rows.append([*a, top])
    return np.array(rows)


def town():
    from shapely import Point

    blocks = []
    lots = []
    survey = extract(CENTRE)
    for i, raw in sorted(survey.items()):
        q = fit(i, raw)
        x, z, h = q.min(0)
        u, w, top = q.max(0)
        x, z = round((x + u) * 0.5), round((z + w) * 0.5)
        if not CENTRE.covers(Point(x, z)) or top - h < 2.15:
            continue
        p = footprint(q)
        if p.area < 32:
            continue
        lots.append(p)
        # The ice cream shop has separate exterior walls and a working door.
        # The other models retain the survey's roof triangles and recesses.
        if i == 1556775:
            continue
        q -= np.array([x, z, h])
        from shapely.affinity import translate

        sides = facades(translate(p, -x, -z), q)
        # Five-centimetre coordinates relative to each building. Drop floors
        # and triangles that would collapse at this precision.
        pts, index = np.unique(
            np.rint(q[:, [0, 2, 1]] * 20).astype(int), axis=0, return_inverse=True
        )
        index = index.reshape(-1, 3)
        faces, n = normals(pts[index].reshape(-1, 3).astype(float))
        ok = np.any(faces[:, :, 1] > 0, axis=1) & (np.linalg.norm(n, axis=1) > 0.9)
        blocks.append(
            [
                i,
                x,
                z,
                pts.ravel().tolist(),
                index[ok].ravel().tolist(),
                np.rint(sides * 20).astype(int).ravel().tolist(),
            ]
        )
    return blocks, union_all(lots)


def roof_profile(points, yaw, w, d):
    """Approximate many roof planes by a dominant ridge, eave and roof type."""
    faces, n = normals(points)
    # Work in the local frame of the road-facing front, accounting for
    # footprints that are longer parallel to the street than perpendicular.
    u, v = faces[:, 1] - faces[:, 0], faces[:, 2] - faces[:, 0]
    area = np.abs(u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]) * 0.5
    ground = points[:, 2].min()
    y = faces[:, :, 2] - ground
    ok = (n[:, 2] < -0.08) & (area > 0.025) & (y.min(1) > 1.21)
    if area[ok].sum() < 9:
        return []
    y, n, area = y[ok], n[ok], area[ok]
    area /= area.sum()

    def quantile(x, p):
        order = np.argsort(x)
        return x[order[np.searchsorted(np.cumsum(area[order]), p)]]

    # Ignore chimneys and other projections above the main roof.
    peak = float(quantile(y.max(1), 0.95))
    if peak < 3 or peak > 15.6:
        return []
    flat = np.abs(n[:, 2]) > 0.985
    if area[flat].sum() > 0.69:
        return [max(30, int(round(peak * 10)) - 2), 2]
    axis = n[:, :2] @ np.array([[np.cos(yaw), np.sin(yaw)], [-np.sin(yaw), np.cos(yaw)]])
    steep = np.abs(axis).argmax(1)
    sides = [area[~flat & (steep == k)].sum() for k in range(2)]
    across = sides[1] > sides[0]
    hip = min(sides) > 0.189 and all(
        area[~flat & (steep == k) & (axis[:, k] * sign > 0)].sum() > 0.063
        for k in (0, 1)
        for sign in (-1, 1)
    )
    if hip:
        # A high point reaching an end wall usually indicates a cross
        # gable rather than hips. Reject the shorter false ridges too.
        planar = (points[:, :2] - points[:, :2].mean(0)) @ np.array(
            [[np.cos(yaw), np.sin(yaw)], [-np.sin(yaw), np.cos(yaw)]]
        )
        ends = planar[points[:, 2] - ground > peak - 0.53]
        low, high = planar.min(0), planar.max(0)
        hip = bool(len(ends) and np.min(np.minimum(high - ends, ends - low)) > 0.73)
    if hip:
        across = w > d
    span = d if across else w
    eave = float(quantile(y.min(1), 0.337))
    eave = max(3.0, peak - min(span * 0.596, 4.906), min(eave, peak - 0.23))
    if peak - eave < 0.38:
        return [max(30, int(round(peak * 10)) - 2), 2]
    return [int(round(eave * 10)), int(round((peak - eave) * 10)) * (-1 if across else 1)] + (
        [1] if hip else []
    )


def rooflines(houses, roads):
    from shapely import LineString
    from scipy.spatial import cKDTree

    bounds = union_all([LineString(line).buffer(161) for _, _, line in roads])
    raw = extract(bounds)
    survey = [raw[j] for j in sorted(raw)]
    centers = np.array([((q.min(0) + q.max(0)) / 2)[:2] for q in survey])
    tree = cKDTree(centers)
    gaps, ids = tree.query(np.array(houses)[:, :2])
    # The high-resolution state footprint and 3D projects use different
    # vintages. Skip uncertain, distant or ambiguous matches.
    profiles = []
    seen = set()
    for c, g, i in zip(houses, gaps, ids):
        x, z, yaw, w, d = c
        if i in seen or g > min(4.4, min(w, d) * 0.51):
            profiles.append([])
            continue
        seen.add(i)
        profiles.append(roof_profile(survey[i], yaw, w, d))
    if sum(bool(p) for p in profiles) < 0.94 * len(houses):
        raise ValueError("unexpected coverage from the state building survey")
    return profiles


if __name__ == "__main__":
    blocks, lots = town()
    print("Mystic buildings", len(blocks), "triangles", sum(len(e[4]) // 3 for e in blocks))
    (ROOT / "src/blocks.json").write_text(json.dumps(blocks, separators=(",", ":")) + "\n")
