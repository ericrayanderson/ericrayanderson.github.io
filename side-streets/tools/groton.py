"""Rebuild the bundled Groton Long Point geography. No map service is used in play.

Python 3.12, pip install -r tools/requirements.txt
The Census Bureau's TIGER/Line 2024 files are public domain. Connecticut GIS
Office's 2023 building outlines and impervious surface layers are CC0.
Only shapes, road names, and surface types are requested. No parcel records,
photographs, street numbers or ownership data go into the map.
"""

from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from math import cos, radians, sqrt, atan2, pi, sin
import hashlib
import json
import os
import requests
import shapefile
from shapely import affinity, union_all, set_precision
from shapely.geometry import shape, box, Point, LineString, Polygon
from shapely.ops import nearest_points

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(os.getenv("GROTON_CACHE", ROOT / "node_modules/.groton"))
CACHE.mkdir(exist_ok=True, parents=True)
EXTENT = "-72.0197,41.305,-71.997,41.3249"
STATE = "https://services3.arcgis.com/3FL1kr7L4LvwA2Kb/arcgis/rest/services/"
FOOT = "2D_Building_Footprints/FeatureServer/0"
PAVE = "Impervious_Surface_Land_Connecticut_2023/FeatureServer/1"
# Local east/south plane in metres. x east, z south, y up in Three and Rapier.
CX, CY = -72.009, 41.316
DX = 111319.49 * cos(radians(CY)) / sqrt(1 - 0.00669438 * sin(radians(CY)) ** 2)
DY = 111068.4
BOUNDS = (-724, -853, 925, 1090)
AREA = box(*BOUNDS)
ROAD_AREA = AREA.buffer(-12)
VISTA = AREA.buffer(365, join_style="mitre")


def project(o):
    return affinity.affine_transform(shape(o), [DX, 0, 0, -DY, -DX * CX, DY * CY])


def cached(name, url, params=None):
    path = CACHE / name
    if not path.exists():
        r = requests.get(url, params=params, timeout=70)
        r.raise_for_status()
        path.write_bytes(r.content)
    return path.read_bytes()


def tiger(layer, sha):
    name = f"tl_2024_09180_{layer}"
    content = cached(
        name + ".zip", f"https://www2.census.gov/geo/tiger/TIGER2024/{layer.upper()}/{name}.zip"
    )
    if hashlib.sha256(content).hexdigest() != sha:
        raise ValueError("Source changed, check the Census file before updating.")
    with ZipFile(BytesIO(content)) as z:
        parts = {e: BytesIO(z.read(f"{name}.{e}")) for e in ["shp", "shx", "dbf"]}
    for row in shapefile.Reader(**parts).iterShapeRecords(
        bbox=(-72.025, 41.302, -71.993, 41.329)
    ):
        g = project(row.shape.__geo_interface__)
        if g.intersects(VISTA):
            yield row.record.oid, row.record.FULLNAME, g


def state(name, layer, where, fields="CateTitle"):
    params = dict(
        geometry=EXTENT,
        geometryType="esriGeometryEnvelope",
        inSR=4326,
        outSR=4326,
        spatialRel="esriSpatialRelIntersects",
        outFields=fields,
        where=where,
        f="geojson",
        resultOffset=0,
    )
    data = json.loads(cached(name + ".json", STATE + layer + "/query", params))
    if (
        not data.get("features")
        or data.get("exceededTransferLimit")
        or data.get("properties", {}).get("exceededTransferLimit")
    ):
        raise ValueError("Incomplete state response: " + name)
    for f in data["features"]:
        p = project(f["geometry"]).buffer(0)
        if p.intersects(AREA):
            yield f["properties"].get("CateTitle", "building"), p


def parts(g, kind="Polygon"):
    if g.is_empty:
        return
    if g.geom_type == kind:
        yield g
    elif hasattr(g, "geoms"):
        for geom in g.geoms:
            yield from parts(geom, kind)


def dec(n):
    return int(n) if n == int(n) else n


def xy(p):
    return [dec(round(float(x), 1)) for x in p]


def path(p):
    return [xy(q) for q in p.coords]


def surfaces(g, tol=0.35, threshold=1):
    data = []
    for p in parts(set_precision(g.simplify(tol), 0.1)):
        if p.area < threshold:
            continue
        rings = [path(p.exterior)[:-1]]
        rings += [path(ring)[:-1] for ring in p.interiors if Polygon(ring).area > threshold]
        data.append(rings)
    return data


names = {
    "W Shore Ave": "West Shore Avenue",
    "E Shore Ave": "East Shore Avenue",
    "S Shore Ave": "South Shore Avenue",
    "Island Avenue (Glp)": "Island Avenue",
    "Island Cir N": "Island Circle North",
    "Island Cir S": "Island Circle South",
    "Haley Cres": "Haley Crescent",
    "Palmers Cove Dr": "Palmers Cove Drive",
}


def road_name(original):
    if original in names:
        return names[original]
    end = {"St": "Street", "Dr": "Drive", "Rd": "Road", "Ave": "Avenue", "Cir": "Circle"}
    h, _, t = original.rpartition(" ")
    return h + " " + end[t] if t in end else original


def road_data():
    items = []
    # Remove duplicate TIGER aliases and the pedestrian boardwalk.
    for code, name, geom in tiger(
        "roads", "bcedf59878dc332ede50c6b27f90fd16a9f79b65adafeacecf3684a6f8899550"
    ):
        if code in (8043, 690, 6882, 8045, 8052, 4432):
            continue
        for line in parts(geom.intersection(ROAD_AREA), "LineString"):
            if line.length < 8 or not name:
                continue
            width = 7.4
            if code == 3201:
                width = 10.6
            elif code in (310, 319, 268, 4430, 6879, 6875, 9301, 4422, 5659, 5634):
                width = 8.3
            elif code in (6883, 3208, 8047, 5680, 9294, 6888, 9299):
                width = 6.1
            items.append((road_name(name), width, line))
    # Access lanes present in Connecticut's pavement and driveway layer but
    # missing from TIGER. Ends are projected onto the matching street below.
    spurs = [
        (
            "Mumford Cove Road",
            4.1,
            [(208, -568), (226, -575), (292, -586), (316, -592), (332, -600), (340, -618)],
        ),
        (
            "Mumford Cove Road",
            4.0,
            [(193, -594), (211, -599), (229, -604), (234.5, -605.8), (240.8, -608.4)],
        ),
        ("Groton Long Point Road", 5.8, [(415, -451), (413, -494), (409.8, -523.7)]),
        ("Groton Long Point Road", 4.4, [(359, -448), (355, -479), (352, -518)]),
        ("Groton Long Point Road", 4.0, [(453, -455), (452, -478)]),
        ("Marina Lane", 6.1, [(762, -596), (754, -622), (757, -650), (754, -677)]),
        ("Marina Lane", 6, [(730, -572), (728, -603)]),
        ("Palmer Cove", 4.3, [(728, -572), (731, -473), (742, -447), (754, -424)]),
        ("Atlantic Avenue", 4.7, [(-557, 60), (-581, 57), (-601, 68), (-632, 98)]),
        # The marina drive passes the north wall of the clubhouse.
        (
            "Beach Road",
            4.4,
            [(-58, 441), (-70, 438), (-81, 431), (-92, 423), (-105, 416), (-117, 418)],
        ),
        ("Neptune Drive", 4.6, [(-367, -567), (-389, -559), (-421, -550), (-456, -545)]),
    ]
    main = union_all([q[2] for q in items])
    for name, w, pts in spurs:
        ref = Point(pts[0])
        node = nearest_points(main, ref)[0]
        pts[0] = list(node.coords[0])
        items.append((name, w, LineString(pts)))
    # Node the lines before simplifying. Every street that meets another
    # shares precisely the same endpoint, even at an oblique intersection.
    merged = union_all([i[2] for i in items], grid_size=0.1)
    lines = []
    for part in parts(merged, "LineString"):
        if part.length < 0.1:
            continue
        mid = part.interpolate(0.5, normalized=True)
        label, width, _ = min(items, key=lambda it: it[2].distance(mid))
        lines.append((label, width, part.simplify(0.36)))
    return lines


# Fictional businesses occupy the game version of existing paved lots.
# Coordinates are the middle of each forecourt. Local +z faces the street.
SITES = {
    "market": (409, -531, 0.11, 43, 42),
    "garage": (-61, -553, pi + 0.28, 43, 45),
    "depot": (756, -690, 0, 43, 45),
    "diner": (-88, 454, 0.98, 39, 35),
    "yard": (710, -700, 0, 50, 50),
    "court": (160, -542, 0, 51, 51),
}
HOME = (245.93, -603.25)


def oriented(x, z, yaw, w, d):
    return affinity.rotate(
        box(x - w / 2, z - d / 2, x + w / 2, z + d / 2), -yaw, origin=(x, z), use_radians=True
    )


def polygon(s):
    return Polygon(s)


def canopy():
    # NOAA C-CAP 2016 high-resolution land-cover classes via UConn CLEAR.
    # Read only the categorical values. The appearance and height of the
    # trees are procedural. ArcGIS returns geographic cells 1e-5 degrees wide.
    import numpy as np
    import png

    raw = cached(
        "landcover.png",
        "https://clear-gis.uconn.edu/arcgis/rest/services/LandcoverCT/CCAP_Landcover2016_1m/MapServer/export",
        dict(
            f="image",
            format="png32",
            bbox=EXTENT,
            bboxSR=4326,
            imageSR=4326,
            size="2270,1990",
            transparent="true",
        ),
    )
    width, height, rows, _ = png.Reader(bytes=raw).asRGBA8()
    if (width, height) != (2270, 1990):
        raise ValueError("Check C-CAP map resolution.")
    # ArcGIS png32 uses the RGB class colours even for transparent cells.
    data = b"".join(bytes(row) for row in rows)
    rgb = np.frombuffer(data, dtype=np.uint8).reshape(height, width, 4)[:, :, :3]
    wood = {(6, 159, 57), (0, 91, 91)}
    scrub = {(108, 108, 0), (241, 108, 0), (108, 0, 108)}
    classes = np.zeros((height, width), dtype=np.uint8)
    for kind, colours in [(1, scrub), (2, wood)]:
        for colour in colours:
            classes[np.all(rgb == colour, axis=2)] = kind
    # A resampled map has blended colours instead of a class palette.
    palette = np.unique(rgb.reshape(-1, 3), axis=0)
    if len(palette) > 256 or not np.any(classes == 2):
        raise ValueError("Check C-CAP class colours.")
    west, _, _, north = map(float, EXTENT.split(","))

    def cover(x, z):
        i, j = int((CX + x / DX - west) * 1e5), int((north - CY + z / DY) * 1e5)
        return int(classes[j, i])

    return cover


def features():
    lines = road_data()
    network = union_all([line for _, _, line in lines])
    paths = union_all([line.buffer(w / 2, quad_segs=5) for name, w, line in lines]).simplify(0.12)
    water = union_all(
        [
            g
            for i, l, g in tiger(
                "areawater", "d5786eeacdee7ad2263b0c5233c6c02e0f6f4db0be66a683283487740efee614"
            )
        ]
    )
    land = VISTA.difference(water).buffer(0)
    # Make bridge decks contiguous with the road surface, even where
    # hydrography from a different year cuts across an abutment.
    land = land.union(paths.buffer(0.7)).buffer(0.5).buffer(-0.5).simplify(0.42)
    # Along the exposed East Shore the census water line follows the
    # outer rocks. The drivable seawall sits much nearer the white edge
    # line. The apron outside the wall will be built as riprap at runtime.
    east = union_all([line for name, w, line in lines if name == "East Shore Avenue"])
    cutoff = [
        (442, -171),
        (442, -47),
        (443, 18),
        (440, 49),
        (432, 72),
        (408, 102),
        (383, 140),
        (365, 179),
        (348, 221),
        (375, 265),
        (390, 301),
        (388, 346),
        (391, 393),
        (408, 427),
        (421, 475),
        (423, 567),
        (417, 608),
        (398, 661),
        (386, 702),
        (378, 748),
        (371, 788),
        (368, 835),
        (362, 883),
        (389, 921),
    ]
    open_sea = polygon([*cutoff, (590, 970), (595, -171)])
    land = land.difference(open_sea).union(east.buffer(8.9)).simplify(0.27)
    main_beach = LineString(
        [
            (-717, 184),
            (-670, 207),
            (-604, 198),
            (-550, 208),
            (-477, 249),
            (-335, 367),
            (-239, 469),
            (-175, 555),
            (-153, 621),
            (-157, 694),
        ]
    )
    south_beach = LineString(
        [
            (-85, 965),
            (-46, 924),
            (-1, 891),
            (43, 875),
            (79, 868),
            (124, 880),
            (169, 898),
            (214, 916),
            (237, 925),
        ]
    )
    # Reference shoreline is the water's edge. Widen the foreshore slightly
    # so there is a navigable stretch of beach beyond the boardwalk.
    land = union_all([land, main_beach.buffer(13), south_beach.buffer(10)]).simplify(0.38)
    # Broad salt marshes, a wooded ridge and the tidal channels which split
    # around Island Circle. Approximate centerlines taper near their sources.
    wet = polygon(
        [
            (-383, -314),
            (-316, -254),
            (-201, -247),
            (-154, -222),
            (-52, -269),
            (13, -343),
            (40, -354),
            (-29, -236),
            (-163, -135),
            (-215, -114),
            (-147, -86),
            (-99, 21),
            (-22, 42),
            (35, -17),
            (120, -108),
            (201, -189),
            (319, -220),
            (397, -185),
            (381, -133),
            (251, -52),
            (224, 39),
            (201, 115),
            (54, 176),
            (34, 258),
            (-33, 196),
            (-122, 156),
            (-212, 54),
            (-372, 14),
            (-466, -88),
        ]
    ).buffer(0)
    streams = [
        (
            5.2,
            [
                (-377, -253),
                (-341, -258),
                (-312, -244),
                (-286, -215),
                (-254, -171),
                (-225, -172),
                (-181, -190),
            ],
        ),
        (2.65, [(-181, -190), (-148, -197), (-105, -223), (-71, -244), (-37, -277), (19, -349)]),
        (4.2, [(-222, -171), (-219, -146), (-221, -121), (-207, -101), (-214, -82), (-232, -55)]),
        (
            5.2,
            [
                (-398, 12),
                (-355, 11),
                (-320, 8),
                (-296, 43),
                (-265, 56),
                (-207, 57),
                (-181, 53),
                (-154, 70),
                (-145, 101),
                (-124, 113),
                (-90, 109),
                (-31, 125),
                (11, 127),
                (46, 118),
            ],
        ),
        (
            4.3,
            [
                (46, 118),
                (95, 92),
                (114, 78),
                (129, 50),
                (151, 42),
                (173, -1),
                (197, -3),
                (222, -34),
            ],
        ),
        (2.1, [(222, -34), (226, -103), (320, -143)]),
        (1.9, [(-209, -91), (-198, 56)]),
        (2.4, [(-21, 125), (-5, 163), (-3, 195)]),
        (1.9, [(123, 69), (182, 45), (207, 51)]),
        (1.65, [(164, 14), (203, -4), (225, -15), (258, -20)]),
    ]
    channels = union_all([LineString(q).buffer(w, quad_segs=3) for w, q in streams])
    channels = channels.difference(paths.buffer(2.42, quad_segs=3)).intersection(wet)
    land = land.difference(channels).buffer(0).simplify(0.32)
    sand = union_all(
        [
            main_beach.buffer(20),
            south_beach.buffer(13),
            land.boundary.buffer(5.1).difference(wet),
            box(-222, 752, -168, 1090),
        ]
    ).difference(paths.buffer(0.67))
    walk = next(
        g
        for i, l, g in tiger(
            "roads", "bcedf59878dc332ede50c6b27f90fd16a9f79b65adafeacecf3684a6f8899550"
        )
        if i == 6882
    )
    # Clustered paving for the docks, drives and paths. Trim the little
    # service yards separately so painted parking details remain visible.
    drives = list(
        state(
            "driveways",
            PAVE,
            "CateTitle IN ('driveway','parkinglot','parking','paved_recreation','recreation')",
        )
    )
    paving = list(
        state(
            "network",
            PAVE,
            "CateTitle IN ('road','bridge','paved recreation','parking lot','sidewalk','pavement')",
        )
    )
    paving = [g for k, g in drives + paving if k not in ("road", "bridge") and g.area > 6]
    paving.extend(
        [
            oriented(231.176, -604.52, 0.266, 4.27, 14.88),
            oriented(235.6, -606.51, 0.46, 6.94, 5.13),
            oriented(-58, -574, 0.278, 11, 24),
            oriented(188, -538, 0.13, 65, 6),
            oriented(730, -686, 0, 51, 14),
            oriented(425, -531, 0.11, 45, 18),
        ]
    )
    lots = {k: oriented(*s) for k, s in SITES.items()}
    yard = polygon([(202, -610), (287, -622), (293, -594), (217, -581)])
    pavement = union_all(paving).intersection(land).intersection(AREA).difference(paths)
    keepclear = union_all(list(lots.values()) + [yard, paths.buffer(1.25), walk.buffer(1.1)])
    house_shapes = [
        p
        for _, p in state("houses", FOOT, "1=1", "OBJECTID")
        if AREA.buffer(-6).contains(p.centroid) and p.area > 36 and p.distance(Point(*HOME)) > 8
    ]
    cottages = []
    sites = []
    for g in sorted(house_shapes, key=lambda p: -p.area):
        c = g.minimum_rotated_rectangle
        x, z = c.centroid.coords[0]
        if not land.contains(c.centroid) or keepclear.contains(c.centroid):
            continue
        # Turn a facade toward the road. Match the building's own alignment,
        # never replace a winding waterfront block with a regular grid.
        toward = nearest_points(c.centroid, network)[1]
        facing = atan2(toward.x - x, toward.y - z)
        pts = list(c.exterior.coords)
        a, b = pts[:2]
        first = atan2(b[0] - a[0], b[1] - a[1])
        ang = min([first + t * pi / 2 for t in range(4)], key=lambda t: -cos(t - facing))
        yaw = round(atan2(sin(ang), cos(ang)), 4)
        w = 2 * max(abs((u - x) * cos(yaw) - (v - z) * sin(yaw)) for u, v in pts)
        d = 2 * max(abs((u - x) * sin(yaw) + (v - z) * cos(yaw)) for u, v in pts)
        ratio = min(0.968, sqrt(g.area / c.area) * 1.018)
        w, d = min(19, w * ratio), min(20, d * ratio)
        for scale in (1, 0.91, 0.83, 0.71, 0.60):
            ww, dd = xy((w * scale, d * scale))
            if min(ww, dd) < 4.75:
                break
            foot = oriented(x, z, yaw, ww, dd)
            if keepclear.intersects(foot) or not land.contains(foot):
                continue
            if any(abs(x - a) + abs(z - b) < 32 and foot.intersects(k) for a, b, k in sites):
                continue
            cottages.append([*xy((x, z)), yaw, ww, dd])
            sites.append((x, z, foot.buffer(0.16)))
            break
    # Vary trunk spacing within the actual wooded areas. Don't place
    # canopy centres on driveways, porches or other active game sites.
    cover = canopy()
    from random import Random
    from shapely import prepare

    rand = Random(101)
    footprint = union_all([q[2] for q in sites])
    homespace = union_all(
        [
            footprint.buffer(2.7, quad_segs=2),
            keepclear.buffer(1.67),
            pavement.buffer(1.11, quad_segs=2),
            sand,
            wet,
        ]
    )
    green = land.intersection(AREA.buffer(-4)).difference(homespace)
    prepare(green)
    trees = []
    shrubs = []
    for a in range(-714, 920, 9):
        for b in range(-843, 1087, 9):
            x = a + rand.uniform(-3, 3)
            z = b + rand.uniform(-3, 3)
            kind = cover(x, z)
            if not kind or not green.contains(Point(x, z)):
                continue
            if kind == 1:
                shrubs.append([*xy((x, z)), round(rand.uniform(0.84, 1.88), 1)])
                continue
            density = sum(cover(x + u, z + v) == 2 for u, v in [(5, 0), (-5, 0), (0, 5), (0, -5)])
            low = 5.9 + density * 1.34
            height = round(rand.uniform(low, low + 5.54), 1)
            # The planted verge east of the Casino has low evergreens.
            if -43 < x < -33 and 431.2 < z < 441.2:
                height = min(height, 3.6)
            trees.append([*xy((x, z)), height])
    rand = Random(762)
    # Parked coupes are game props. Choose paved rectangles with a clear
    # margin from all walls and walkways, in the same frame as the facade.
    parking = []
    available = pavement.difference(footprint.buffer(1.82, quad_segs=2)).difference(keepclear)
    prepare(available)
    ranked = []
    for x, z, yaw, w, d in cottages:
        if min(w, d) < 6:
            continue
        for side in (-1, 1):
            for r in (1.2, 0.69, 0.32):
                dx = side * w * r / 2
                dz = d * 0.5 + 4.85
                pt = [x + dx * cos(yaw) + dz * sin(yaw), z - dx * sin(yaw) + dz * cos(yaw)]
                if not available.covers(Point(pt)):
                    continue
                slot = oriented(*pt, yaw, 2.254, 5.111)
                if not available.covers(slot):
                    continue
                gap = slot.distance(paths)
                if gap > 8 or gap < 1.3:
                    continue
                ranked.append((rand.random() + gap / 17, xy(pt), yaw))
                break
    for _, (x, z), yaw in sorted(ranked):
        if any((a - x) ** 2 + (b - z) ** 2 < 30**2 for a, b, _ in parking):
            continue
        parking.append([x, z, round(yaw + (pi if rand.random() > 0.52 else 0), 4)])
    # Fence panels, trimmed hedges and hydrangeas. Keep both the paved
    # drives and a central path to each door free, even on very small lots.
    from shapely.geometry import MultiPoint

    treespace = MultiPoint([(x, z) for x, z, h in trees + shrubs]).buffer(1.25, quad_segs=2)
    restricted = union_all(
        [
            keepclear.buffer(0.98),
            pavement.buffer(0.37),
            footprint.buffer(1.93),
            wet,
            sand,
            treespace,
        ]
    )
    plantable = land.intersection(AREA).difference(restricted)
    prepare(plantable)
    gardens = []
    for x, z, yaw, w, d in cottages:
        if w < 6.4 or rand.random() < 0.12:
            continue
        style = rand.choice(["bloom", "bloom", "hedge", "picket"])
        sides = [-1, 1] if rand.random() < 0.75 else [rand.choice([-1, 1])]
        for side in sides:
            dx = side * max(2.84, w * 0.295)
            for dist in (5.9, 4.2, 3.1):
                dz = d * 0.5 + dist
                pt = xy((x + dx * cos(yaw) + dz * sin(yaw), z - dx * sin(yaw) + dz * cos(yaw)))
                if not plantable.contains(Point(pt)):
                    continue
                if any((a - pt[0]) ** 2 + (b - pt[1]) ** 2 < 3.38**2 for a, b, *_ in gardens):
                    continue
                strip = oriented(*pt, yaw, 3.19, 1.52)
                if not plantable.covers(strip) or strip.distance(paths) > 12.6:
                    continue
                gardens.append([*pt, yaw, style])
                break
    return dict(
        bounds=BOUNDS,
        sites={k: [round(n, 4) for n in val] for k, val in SITES.items()},
        home=HOME,
        roads=[[n, w, path(p)] for n, w, p in lines],
        land=surfaces(land, 0.4, 7),
        boardwalk=path(walk.simplify(0.6)),
        shore=surfaces(land.intersection(sand).difference(footprint), 0.52, 5),
        marsh=surfaces(
            land.intersection(wet).difference(footprint.buffer(2)).difference(paths.buffer(1)),
            1.2,
            12,
        ),
        asphalt=surfaces(paths, 0.21, 2),
        verge=surfaces(paths.buffer(0.54).difference(paths), 0.2, 0.3),
        paving=surfaces(pavement, 0.36, 3),
        cottages=cottages,
        trees=trees,
        shrubs=shrubs,
        parking=parking,
        gardens=gardens,
    )


if __name__ == "__main__":
    data = features()
    for k, v in data.items():
        print(k, len(v))
    dest = ROOT / "src/groton.json"
    dest.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print("Bytes", dest.stat().st_size)
