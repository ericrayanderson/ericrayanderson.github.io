"""Build the Route 215 extension from TIGER, state building polygons,
NOAA vegetation classes and the USGS elevation model.

Run after the two Groton scripts. No source imagery is distributed.
"""

from io import BytesIO
from zipfile import ZipFile
from base64 import b64encode
from math import sqrt, ceil, floor, pi, sin, cos, atan2
from random import Random
import hashlib
import json
import shapefile
import buildings
import numpy as np
import png
import tifffile
from scipy import ndimage as ndi
from shapely import union_all, set_precision, prepare, contains_xy, STRtree
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import nearest_points, substring
from groton import (
    ROOT,
    DX,
    DY,
    CX,
    CY,
    CACHE,
    cached,
    STATE,
    FOOT,
    project,
    surfaces,
    parts,
    oriented,
    xy,
    path,
    road_name,
)


# All coordinates share Groton Long Point's local metric system.
def ll(x, z):
    return CX + x / DX, CY - z / DY


def extent(bounds):
    x, z, r, b = bounds
    return ",".join(f"{n:.9f}" for n in (*ll(x, b), *ll(r, z)))


def source(layer):
    hashes = {
        "roads": "bcedf59878dc332ede50c6b27f90fd16a9f79b65adafeacecf3684a6f8899550",
        "areawater": "d5786eeacdee7ad2263b0c5233c6c02e0f6f4db0be66a683283487740efee614",
    }
    name = "tl_2024_09180_" + layer
    raw = cached(
        name + ".zip", f"https://www2.census.gov/geo/tiger/TIGER2024/{layer.upper()}/{name}.zip"
    )
    if hashlib.sha256(raw).hexdigest() != hashes[layer]:
        raise ValueError("Unrecognized TIGER file")
    with ZipFile(BytesIO(raw)) as arch:
        streams = {key: BytesIO(arch.read(name + "." + key)) for key in ("shp", "shx", "dbf")}
    for record in shapefile.Reader(**streams).iterShapeRecords(
        bbox=(-72.026, 41.302, -71.949, 41.365)
    ):
        yield record.record.oid, record.record.FULLNAME, project(record.shape.__geo_interface__)


def state_houses():
    # Narrow envelopes keep each response within the state feature limit.
    areas = [
        (-480, -1750, 2170, -280),
        (-520, -3110, 2780, -1750),
        (-690, -4020, 2170, -3080),
        (2170, -3960, 3900, -2940),
        (1300, -4700, 3920, -3960),
    ]
    seen = set()
    for i, env in enumerate(areas):
        page = 0
        while True:
            params = dict(
                geometry=extent(env),
                geometryType="esriGeometryEnvelope",
                inSR=4326,
                outSR=4326,
                spatialRel="esriSpatialRelIntersects",
                outFields="OBJECTID",
                where="1=1",
                f="geojson",
                orderByFields="OBJECTID",
                resultOffset=page,
            )
            raw = cached("mystic-feet-%s-%s.json" % (i, page), STATE + FOOT + "/query", params)
            data = json.loads(raw)
            if "features" not in data:
                raise ValueError(str(data)[:200])
            for f in data["features"]:
                key = f["properties"]["OBJECTID"]
                if key in seen:
                    continue
                seen.add(key)
                yield project(f["geometry"]).buffer(0)
            if not (
                data.get("exceededTransferLimit")
                or data.get("properties", {}).get("exceededTransferLimit")
            ):
                break
            if not data["features"]:
                raise ValueError("Bad state page")
            page += len(data["features"])


def vegetation():
    bounds = (-720, -4896, 4104, -24)
    w, h = 2412, 2436
    raw = cached(
        "mystic-forest.png",
        "https://clear-gis.uconn.edu/arcgis/rest/services/LandcoverCT/CCAP_Landcover2016_1m/MapServer/export",
        dict(
            f="image",
            format="png32",
            bbox=extent(bounds),
            bboxSR=4326,
            imageSR=4326,
            size=f"{w},{h}",
            transparent="true",
        ),
    )
    width, height, rows, _ = png.Reader(bytes=raw).asRGBA8()
    if (width, height) != (w, h):
        raise ValueError("Unexpected C-CAP resolution")
    pix = np.frombuffer(b"".join(bytes(row) for row in rows), np.uint8).reshape(h, w, 4)[:, :, :3]
    colors = np.unique(pix[::4, ::4].reshape(-1, 3), axis=0)
    print("land cover palette", len(colors))
    mask = np.zeros((h, w), np.uint8)
    for kind, colours in [
        (1, [(108, 108, 0), (241, 108, 0), (108, 0, 108)]),
        (2, [(6, 159, 57), (0, 91, 91)]),
    ]:
        for colour in colours:
            mask[np.all(pix == colour, axis=2)] = kind
    if not np.any(mask == 2):
        raise ValueError("Wrong class palette")

    def read(x, z):
        # ArcGIS pads the shorter extent to keep pixels square in
        # geographic degrees even though a degree of latitude is longer.
        i = int((x - bounds[0]) * 0.5)
        j = int(h * 0.5 + (z - (bounds[1] + bounds[3]) * 0.5) * DX / (2 * DY))
        return mask[j, i] if 0 <= i < w and 0 <= j < h else 0

    return read


X0, Z0, X1, Z1 = -1152, -5184, 4464, 1584
RES, STEP = 4, 12


def fetch_height(i, j, nx, nz):
    from requests import RequestException

    x, z = X0 + RES * i, Z0 + RES * j
    bounds = x - 2, z - 2, x + RES * nx - 2, z + RES * nz - 2
    name = f"mystic-height-{i}-{j}-{nx}-{nz}.tif"
    if nx == min(470, (X1 - X0) // RES + 1 - i) and nz == min(565, (Z1 - Z0) // RES + 1 - j):
        name = f"mystic-height-{i}-{j}.tif"
    try:
        # A run resumed after a timeout should reuse any smaller tiles.
        if (
            not (CACHE / name).exists()
            and any(CACHE.glob(f"mystic-height-{i}-{j}-*-*.tif"))
            and max(nx, nz) >= 245
        ):
            raise RequestException("Reusing a subdivision")
        raw = cached(
            name,
            "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage",
            dict(
                bbox=extent(bounds),
                bboxSR=4326,
                imageSR=4326,
                size=f"{nx},{nz}",
                format="tiff",
                pixelType="F32",
                interpolation="RSP_BilinearInterpolation",
                renderingRule='{"rasterFunction":"None"}',
                adjustAspectRatio="false",
                f="image",
            ),
        )
    except RequestException:
        if max(nx, nz) < 245:
            raise
        if nz >= nx:
            n = nz // 2
            return np.vstack((fetch_height(i, j, nx, n), fetch_height(i, j + n, nx, nz - n)))
        n = nx // 2
        return np.hstack((fetch_height(i, j, n, nz), fetch_height(i + n, j, nx - n, nz)))
    tile = tifffile.imread(BytesIO(raw))
    if tile.shape != (nz, nx) or not np.isfinite(tile).all():
        raise ValueError("Height file incomplete")
    return tile


def heights():
    w = (X1 - X0) // RES + 1
    h = (Z1 - Z0) // RES + 1
    dem = np.empty((h, w), np.float32)
    for j in range(0, h, 565):
        for i in range(0, w, 470):
            nx, nz = min(w - i, 470), min(h - j, 565)
            dem[j : j + nz, i : i + nx] = fetch_height(i, j, nx, nz)
    print("dem", dem.shape, dem.min(), dem.max())
    return dem


PRIMARY = {
    267: "South Elm Street",
    5667: "Elm Street",
    4425: "Noank Road",
    716: "Water Street",
    320: "West Main Street",
    314: "East Main Street",
    343: "West Main Street",
    1950: "Groton Long Point Road",
    3259: "New London Road",
    4405: "New London Road",
    5664: "Fishtown Road",
}
TOWN = {
    267,
    5667,
    4425,
    716,
    320,
    314,
    343,
    1950,
    3259,
    4405,
    5664,
    1962,
    9309,
    5670,
    706,
    1975,
    5673,
    5674,
    9310,
    707,
    6886,
    8050,
    8048,
    1963,
    1964,
    3210,
    3211,
    5676,
    5675,
    8051,
    2009,
    1972,
    3218,
    3219,
    342,
    5685,
    6891,
    9317,
    5680,
    5686,
    3221,
    5688,
    6314,
    3808,
    3805,
    3806,
    7501,
    7502,
    295,
    2638,
    1966,
    1973,
    3220,
    8055,
    3204,
    691,
    709,
    6885,
    8115,
    329,
    760,
    3272,
    6315,
    713,
    714,
    1958,
    8054,
    3212,
    711,
    3213,
}
LABELS = {
    342: "West Mystic Avenue",
    295: "East Main Street",
    329: "West View Avenue",
    9317: "High Street",
    3805: "Washington Street",
    3218: "Fort Rachel Place",
}
START = (843.1, -841.0)
NEW_BOUNDS = (-724, -4665, 3852, 1090)
EXT = box(-615, -4650, 3835, -225)
TILE = 144


def new_roads(old):
    # Link to the three existing streets at the old playable limit.
    items = []
    for code, raw, g in source("roads"):
        if code not in TOWN:
            continue
        label = PRIMARY.get(code, LABELS.get(code, road_name(raw)))
        width = (
            10.6
            if code in PRIMARY
            else 8.4 if code in (706, 691, 1962, 707, 342, 6886, 6314, 3808, 3805, 295) else 7.4
        )
        if code == 8115:
            width = 6.2
        # The surveyed Elm / US 1 junction in West Mystic is split by 3.7 m.
        if label == "New London Road":
            g = LineString(
                [
                    (2849.8, -4094.8) if abs(x - 2850) < 0.1 and abs(z + 4091.1) < 0.1 else (x, z)
                    for x, z in g.coords
                ]
            )
        if code == 1962:
            g = substring(g, 0, g.project(Point(913, -671.3)))
            g = LineString([*list(g.coords)[:-1], (913, -671.3)])
        if code == 9309:
            g = substring(g, 0, g.project(Point(913, -635)))
            g = LineString([*list(g.coords)[:-1], (913, -635)])
        for line in parts(g.intersection(EXT), "LineString"):
            items.append((label, width, line))
    connector = next(l for n, w, l in items if n == "South Elm Street")
    items.append(("Groton Long Point Road", 10.6, LineString([START, connector.coords[0]])))
    net = union_all([r[2] for r in items], grid_size=0.1)
    edges = []
    for g in parts(net, "LineString"):
        if g.length < 0.08:
            continue
        mid = g.interpolate(0.5, normalized=True)
        name, w, _ = min(items, key=lambda t: t[2].distance(mid))
        line = g.simplify(0.45)
        # Through the tight blocks the distance between opposite walls
        # shrinks to 11 m. Leave sidewalks instead of parking lanes there.
        if name == "Water Street" and w > 10 and mid.y < -4080:
            w = 7.2
        if name == "New London Road" and mid.x > 3018:
            w = 7.6
        if name == "Steamboat Wharf":
            # Steer around the inn's corner into the riverside parking lot.
            turns = {(3274.3, -4218.3): (3276.2, -4220.1), (3268.9, -4231.5): (3270.7, -4230.6)}
            line = LineString(
                [turns.get((round(x, 1), round(z, 1)), (x, z)) for x, z in line.coords]
            )
        edges.append((name, w, line))
    # Use only connected streets. TIGER sometimes describes paths that
    # end at a parking lot, a footbridge or a separate island.
    nodes = {tuple(p) for name, w, line in old["roads"] for p in line}
    data = []
    while edges:
        nxt = []
        for label, w, line in edges:
            ends = set(map(tuple, path(line)))
            if nodes.isdisjoint(ends):
                nxt.append((label, w, line))
                continue
            data.append((label, w, line))
            nodes.update(ends)
        if len(nxt) == len(edges):
            break
        edges = nxt
    if edges:
        print("Skipped unlinked streets", set(e[0] for e in edges))
    print(
        "roads", len(data), len(set(e[0] for e in data)), round(sum(l.length for _, _, l in data))
    )
    return data


def polygons(data):
    return union_all([Polygon(p[0], p[1:]).buffer(0) for p in data])


def terrain_and_roads(old, lines):
    old_land = polygons(old["land"])
    water = union_all([g for _, _, g in source("areawater") if g.intersects(EXT)])
    paving = union_all([l.buffer(w / 2, quad_segs=4) for name, w, l in lines]).simplify(0.13)
    island = box(X0 + 8, Z0 + 8, X1 - 8, 72)
    # Keep actual coastlines, ignoring slivers smaller than a road shoulder.
    next_land = island.difference(water).buffer(1.3).buffer(-1.3).simplify(0.95)
    new = next_land.difference(box(-1190, -1200, 1268, 150))
    new = new.union(paving.buffer(1.3))
    # Refine the TIGER water line around the wharves on both banks.
    # The granite walls near Steamboat Wharf, the park along Cottrell
    # Street and the ice cream shop pier are well inside a Census polygon.
    west = [
        (3336, -4514),
        (3331.8, -4501),
        (3331.8, -4471.5),
        (3336.5, -4471.5),
        (3329.4, -4410),
        (3317.3, -4411.9),
        (3292.6, -4379),
        (3311.4, -4375.9),
        (3306.7, -4344.5),
        (3333.7, -4339.8),
        (3332.8, -4330.4),
        (3351.4, -4328.8),
        (3349, -4312.3),
        (3347.4, -4308.3),
        (3342.8, -4297.4),
        (3336.5, -4276.2),
        (3325.5, -4260.2),
        (3289.4, -4203.8),
        (3284.7, -4194.3),
        (3272.2, -4188.8),
        (3252.9, -4224.5),
        (3240.8, -4219),
        (3250.2, -4187.2),
        (3245.9, -4180.6),
        (3228.2, -4176.7),
        (3214.1, -4141),
        (3207.5, -4110.8),
        (3210.6, -4095.9),
        (3182, -4056.3),
        (3179.2, -4032.7),
    ]
    east = [
        (3524, -4450),
        (3491, -4431.1),
        (3476.5, -4437.4),
        (3404.7, -4307.6),
        (3403.1, -4301.6),
        (3394.1, -4291.9),
        (3386.7, -4259),
        (3380.4, -4247.2),
        (3318.4, -4139.8),
        (3314.1, -4127.2),
    ]
    new = union_all(
        [
            new,
            Polygon([*west, (3150, -4032.7), (3166, -4514)]),
            Polygon([*east, (3461, -4127.2), (3568, -4450)]),
        ]
    )
    channel = Polygon(
        [
            *west[:-1],
            (3179.2, -4032.7),
            (3207, -4031),
            (3278, -4100),
            (3308, -4130),
            *east[::-1],
            (3519, -4463),
            (3435, -4514),
        ]
    )
    if not channel.is_valid:
        raise ValueError("The Mystic River banks cross")
    deck = LineString([(3324, -4305.6), (3345, -4303.9), (3371.6, -4301.2), (3431, -4293.7)])
    new = union_all([new.difference(channel), deck.buffer(7.84), paving.buffer(1.3)])
    new = new.union(old_land.intersection(box(800, -1218, 1290, -280))).buffer(0)
    delta = set_precision(new.difference(old_land), 0.1)
    # No phantom land in the sound off the Point.
    delta = delta.difference(box(-1200, -1024, 580, 80))
    shoreline = union_all([old_land, delta])
    bands = union_all(
        [
            l.buffer(w / 2 + 1.32, quad_segs=2)
            for n, w, l in lines
            if w >= 8 or l.centroid.y < -3810
        ]
    ).intersection(shoreline)
    bands = bands.difference(paving.buffer(0.02))
    blocks = union_all(
        [
            box(3152, -4318, 3329, -4290),
            box(3281, -4358, 3346, -4253),
            box(3427, -4308, 3521, -4266),
            box(3084, -4158, 3155, -4103),
            box(3371, -4175, 3450, -4091),
            Polygon([(3186, -4262), (3296, -4279), (3288, -4207), (3254, -4221), (3191, -4210)]),
            Polygon([(3432, -4312), (3441, -4333), (3481, -4337), (3467, -4302), (3431, -4294)]),
            Polygon(
                [
                    (3138, -4226),
                    (3212, -4231),
                    (3203, -4131),
                    (3169, -4137),
                    (3163, -4066),
                    (3136, -4069),
                    (3142, -4122),
                    (3111, -4130),
                ]
            ),
            Polygon([(3448, -4283), (3546, -4248), (3519, -4207), (3426, -4236)]),
        ]
    )
    bands = union_all([bands, blocks.intersection(shoreline).difference(paving)]).simplify(0.13)
    if paving.difference(shoreline).area > 0.1:
        raise ValueError("A road leaves the land")
    print(
        "base and expanded land, km2",
        round(old_land.area * 1e-6, 3),
        round(shoreline.area * 1e-6, 3),
    )
    return shoreline, delta, paving, bands


def sidewalks(lines, paving, land):
    # Offset the complete street network to leave every intersection
    # clear. Narrower walks continue around corners onto side streets.
    area = box(2968, -4384, 3560, -3922)
    main, side = [], []
    for name, w, line in lines:
        section = line.intersection(area)
        if section.is_empty:
            continue
        if name in ("West Main Street", "East Main Street", "Water Street"):
            main.append(section.buffer(w / 2 + 3.77, quad_segs=4))
        else:
            side.append(section.buffer(w / 2 + 2.21, quad_segs=3))
    inner = paving.intersection(area.buffer(23))
    edge = inner.buffer(0.082, quad_segs=3)
    width = union_all([*main, *side])
    setback = oriented(3380.75, -4299.78, -0.1135, 67.641, 16.16)
    walks = width.difference(setback).intersection(land.buffer(-0.096)).difference(edge)
    walks = walks.buffer(-0.33, quad_segs=2).buffer(0.33, quad_segs=2)
    curbs = walks.intersection(inner.buffer(0.327, quad_segs=2))
    return surfaces(walks, 0.082, 0.63), surfaces(curbs, 0.047, 0.096)


def boundaries_for_mesh(land):
    # Almost all interior tiles can use a regular grid. Only shoreline tiles
    # need stored polygon rings. Keep tile edges aligned to the survey.
    full = []
    coast = []
    prepare(land)
    for i in range(X0 // TILE, X1 // TILE):
        for j in range(Z0 // TILE, 1):
            cell = box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE)
            if land.covers(cell):
                full.append([i, j])
            elif land.intersects(cell):
                rings = surfaces(land.intersection(cell), 0.03, 0.035)
                if rings:
                    coast.append([i, j, rings])
    print("ground patches", len(full), len(coast))
    return full + coast


def save_json(name, data):
    buf = json.dumps(data, separators=(",", ":")) + "\n"
    (ROOT / "src" / name).write_text(buf)
    print(name, "size", len(buf))


def survey(land, cottages, paving):
    dem = heights()
    if dem.min() < -20 or dem.max() > 85:
        raise ValueError("Bad DEM values")
    prepare(land)
    stride = STEP // RES
    cut = np.s_[::stride, ::stride]
    x = X0 + np.arange(dem.shape[1]) * RES
    z = Z0 + np.arange(dem.shape[0]) * RES
    dry = contains_xy(land, x[None, :], z[:, None])
    dist = ndi.distance_transform_edt(dry)[cut] * RES
    X, Z = np.meshgrid(x[::stride], z[::stride])
    base = json.loads((ROOT / "src/terrain.json").read_text())
    base_h = np.reshape(np.array(base["cm"]) / 100, (base["height"], base["width"]))
    x, z = base["x"], base["z"]
    assert (x - X0) % STEP == 0 and (z - Z0) % STEP == 0 and base["step"] == STEP
    a, b = (x - X0) // STEP, (z - Z0) // STEP
    fixed = np.s_[b : b + base["height"], a : a + base["width"]]
    # Both surveys use the same datum and the exact same 12 m grid.
    # Ease into the earlier survey across the old world boundary.
    h = np.maximum(0, ndi.gaussian_filter(dem, 2.32)[cut] - 1.22) * 0.83
    cap = np.maximum(0, dist - 8) * 0.155
    h = np.minimum(h, cap)
    old = np.zeros_like(h, dtype=bool)
    old[fixed] = True
    near = ndi.distance_transform_edt(~old) * STEP
    expand = np.pad(
        base_h,
        ((b, h.shape[0] - b - base["height"]), (a, h.shape[1] - a - base["width"])),
        mode="edge",
    )
    h = expand + (h - expand) * np.clip(near / 150, 0, 1)
    # Level the abutments and downtown blocks. Extend through the truss
    # so the bridge deck is a single smooth surface from bank to bank.
    town = union_all([box(3121, -4380, 3538, -4212), box(3057, -4245, 3210, -4057)])
    core = contains_xy(town, X, Z)
    coast = contains_xy(paving.buffer(13.7), X, Z)
    roofs = union_all([oriented(*c).buffer(4, quad_segs=1) for c in cottages])
    grades = np.where(contains_xy(roofs, X, Z), 0.42, np.where(coast, 0.77, 1.42))
    for i in range(38):
        h = np.minimum(h, cap)
        h[core] = 1.17
        h[fixed] = base_h
        lo, hi = ndi.minimum_filter(h, 3), ndi.maximum_filter(h, 3)
        h = np.maximum(np.minimum(h, lo + grades), np.minimum((lo + hi) * 0.5, hi - grades))
        h = ndi.gaussian_filter(h, 0.50 if i < 8 else 0.34)
    # Ease the edge of a slab into the bank over several sample cells.
    blend = np.clip(ndi.distance_transform_edt(~core) * STEP / 70.0, 0, 1)
    h = 1.17 + (h - 1.17) * (blend**2 * (3 - 2 * blend))
    h[fixed] = base_h
    cm = np.rint(np.maximum(h, 0) * 100).astype("<u2")
    # Encode the low and high bytes separately, so the high bytes of
    # nearby samples compress efficiently on a static HTTPS host.
    data = np.concatenate([(cm & 255).ravel(), (cm >> 8).ravel()]).astype(np.uint8)
    print("survey", cm.shape, cm.max())
    return dict(
        x=X0,
        z=Z0,
        step=STEP,
        width=h.shape[1],
        height=h.shape[0],
        packed=b64encode(data.tobytes()).decode("ascii"),
    )


def ground_cells(land, paving, bands):
    data = {}
    for i, j, *detail in boundaries_for_mesh(land):
        data[i, j] = [i, j, detail[0] if detail else 1]
    # Some new streets start in the apron of the original Groton mesh.
    # Keep their paint and shoulders, without laying duplicate ground.
    for idx, area in enumerate((paving, bands), 3):
        prepare(area)
        x, z, r, b = area.bounds
        for i in range(floor(x / TILE), ceil(r / TILE)):
            for j in range(floor(z / TILE), ceil(b / TILE)):
                cell = box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE)
                if area.intersects(cell):
                    shape = surfaces(area.intersection(cell), 0.04, 0.03)
                    if not shape:
                        continue
                    rec = data.setdefault((i, j), [i, j, 0])
                    while len(rec) < idx:
                        rec.append([])
                    rec.append(shape)
    return list(data.values())


def driveways(cottages, homes, streets, land, downtown):
    # Connect a private apron to the closest curb, starting beside the
    # house or at a front corner. Keep the whole strip off other lots.
    roads = [line for _, _, line in streets]
    lookup = STRtree(roads)
    obstacles = STRtree(homes)
    prepare(downtown)
    out = []
    for n, (x, z, yaw, w, d) in enumerate(cottages):
        c, s = cos(yaw), sin(yaw)

        def local(u, v):
            return Point(x + c * u + s * v, z - s * u + c * v)

        sign = 1 if n % 3 else -1
        for side, end in [(w * 0.5 + 2.212, d * 0.186), (w * 0.374, d * 0.5 + 1.63)]:
            for k in [sign, -sign]:
                p = local(side * k, end)
                road = lookup.nearest(p)
                line = roads[road]
                margin = streets[road][1] / 2
                q = nearest_points(p, line)[1]
                dist = p.distance(q)
                if dist - margin < 3.23 or dist > 49:
                    continue
                center = LineString([p, q])
                q = center.interpolate(dist - margin + 0.26)
                strip = LineString([p, q]).buffer(1.744 if w > 10 else 1.537, cap_style=2)
                if downtown.intersects(strip) or not land.contains(strip):
                    continue
                if len(obstacles.query(strip, predicate="intersects")):
                    continue
                out.append(strip)
                break
            else:
                continue
            break
    print("Residential approaches", len(out))
    return out


def district(old, land, lines, paving, lots):
    # Occupied downtown blocks have their own facades and collision hulls.
    downtown = union_all(
        [
            lots.buffer(2.2, quad_segs=1),
            LineString(
                [
                    (3070, -4252),
                    (3159, -4285),
                    (3190, -4296),
                    (3268, -4307),
                    (3372, -4301),
                    (3461, -4292),
                    (3510, -4272),
                ]
            ).buffer(38),
            LineString([(3159, -4285), (3143, -4215), (3078, -4076), (3064, -3950)]).buffer(37),
            box(3280, -4376, 3447, -4241),
        ]
    )
    before = box(-794, -850, 923, 1100)
    network = union_all([o for _, _, o in lines])
    clear = union_all([paving.buffer(2.95, quad_segs=2), before, downtown])
    limits = box(*NEW_BOUNDS).buffer(-8)
    prepare(clear)
    prepare(land)
    occupied = {}
    entries = []
    footprints = []
    for p in sorted(state_houses(), key=lambda k: -k.area):
        if p.area < 38 or p.area > 2450:
            continue
        c = p.minimum_rotated_rectangle
        x, z = xy(c.centroid.coords[0])
        q = Point(x, z)
        if clear.contains(q) or not limits.contains(q) or not land.contains(q):
            continue
        to = nearest_points(q, network)[1]
        if q.distance(to) > 162:
            continue
        facing = atan2(to.x - x, to.y - z)
        pts = list(c.exterior.coords)
        a, b = pts[:2]
        first = atan2(b[0] - a[0], b[1] - a[1])
        ang = min([first + t * pi / 2 for t in range(4)], key=lambda t: -cos(t - facing))
        yaw = round(atan2(sin(ang), cos(ang)), 4)
        w = 2 * max(abs((u - x) * cos(yaw) - (v - z) * sin(yaw)) for u, v in pts)
        d = 2 * max(abs((u - x) * sin(yaw) + (v - z) * cos(yaw)) for u, v in pts)
        r = min(0.966, sqrt(p.area / c.area) * 1.02)
        w, d = min(19, w * r), min(20, d * r)
        i, j = floor(x / 36), floor(z / 36)
        others = [
            o
            for u in range(i - 1, i + 2)
            for v in range(j - 1, j + 2)
            for o in occupied.get((u, v), ())
        ]
        for f in (1, 0.92, 0.82, 0.72, 0.61):
            ww, dd = xy((w * f, d * f))
            if min(ww, dd) < 4.75:
                break
            poly = oriented(x, z, yaw, ww, dd)
            if (
                clear.intersects(poly)
                or not land.contains(poly)
                or any(poly.intersects(k) for k in others)
            ):
                continue
            entries.append([x, z, yaw, ww, dd])
            occupied.setdefault((i, j), []).append(poly.buffer(0.48, quad_segs=1))
            footprints.append(poly)
            break
    print("houses", len(entries))
    aprons = driveways(entries, footprints, lines, land, downtown)
    cover = vegetation()
    green = land.intersection(limits).difference(before)
    nearby = network.buffer(174, quad_segs=2)
    roadside = network.buffer(79, quad_segs=2)
    occupied = union_all(
        [p.buffer(2.7, quad_segs=1) for p in footprints]
        + [a.buffer(1.06, quad_segs=1) for a in aprons]
        + [paving.buffer(2.33, quad_segs=2), downtown]
    )
    for poly in (nearby, roadside, occupied, green):
        prepare(poly)
    rand = Random(21015)
    trees = []
    shrubs = []
    for a in range(-694, 3834, 10):
        for b in range(-4644, -90, 10):
            x, z = xy([a + rand.uniform(-3.63, 3.63), b + rand.uniform(-3.63, 3.63)])
            plant = cover(x, z)
            if not plant:
                continue
            if not contains_xy(nearby, x, z):
                if rand.random() > 0.065:
                    continue
            elif not contains_xy(roadside, x, z) and rand.random() > 0.52:
                continue
            if not contains_xy(green, x, z) or contains_xy(occupied, x, z):
                continue
            if plant == 1:
                shrubs.append([x, z, round(rand.uniform(0.84, 1.75), 1)])
            else:
                trees.append([x, z, round(rand.uniform(7.1, 16.35), 1)])
    print("trees", len(trees), "shrubs", len(shrubs))
    return entries, trees, shrubs, [path(p.exterior)[:-1] for p in aprons]


def main():
    old = json.loads((ROOT / "src/groton.json").read_text())
    lines = new_roads(old)
    land, delta, paving, bands = terrain_and_roads(old, lines)
    blocks, lots = buildings.town()
    print("Surveyed Mystic exteriors", len(blocks))
    save_json("blocks.json", blocks)
    cottages, trees, shrubs, aprons = district(old, land, lines, paving, lots)
    # The picnic grove borders the exposed sand on the east side of
    # Esker Point. Keep both the access lane and the bathhouse clear.
    beach = Polygon(
        [
            (743, -514),
            (765, -536),
            (763, -569),
            (793, -586),
            (831, -598),
            (902, -595),
            (876, -447),
            (791, -451),
            (768, -478),
        ]
    )
    sand = (
        beach.intersection(land)
        .difference(polygons(old["paving"]))
        .difference(polygons(old["shore"]))
    )
    # The movable leaf carries its own collision surface and deck texture.
    # Keep the road graph and the overview map continuous across the river.
    bridge = [3355.5, -4302.66, -0.1135, 37.8]
    x, z, yaw, length = bridge
    channel = oriented(
        x + 0.5 * length * cos(yaw), z - 0.5 * length * sin(yaw), yaw, length - 0.21, 22
    )
    walks, curbs = sidewalks(lines, paving, land)
    data = dict(
        walks=walks,
        curbs=curbs,
        tile=TILE,
        bounds=NEW_BOUNDS,
        bridge=bridge,
        esker=surfaces(sand, 0.18, 0.3),
        roads=[[name, w, path(line)] for name, w, line in lines],
        cells=ground_cells(
            delta.difference(channel), paving.difference(channel), bands.difference(channel)
        ),
        map=surfaces(land, 1.3, 20),
        cottages=cottages,
        trees=trees,
        shrubs=shrubs,
        aprons=aprons,
    )
    data["profiles"] = buildings.rooflines(
        old["cottages"] + cottages, old["roads"] + data["roads"]
    )
    print("Matched roof profiles", sum(bool(p) for p in data["profiles"]))
    save_json("mystic.json", data)
    save_json("survey.json", survey(land, cottages, paving))


if __name__ == "__main__":
    main()
