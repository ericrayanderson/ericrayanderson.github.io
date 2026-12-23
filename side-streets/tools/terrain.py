"""Sample the USGS 3D Elevation Program for the local terrain mesh.

Run after groton.py. The USGS data are public domain. Dress the survey for
the game's water level, solid bridge decks, house pads and driveable grades.
"""

from io import BytesIO
import json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from shapely import contains_xy, union_all, prepare
from shapely.geometry import Polygon, LineString
from groton import ROOT, CX, CY, DX, DY, cached, oriented, SITES

X0, Z0, X1, Z1 = -792, -912, 992, 1152
RES = 4
STEP = 12


def sample():
    def ll(x, z):
        return CX + x / DX, CY - z / DY

    size = ((X1 - X0) // RES + 1, (Z1 - Z0) // RES + 1)
    bbox = (*ll(X0 - RES * 0.5, Z1 + RES * 0.5), *ll(X1 + RES * 0.5, Z0 - RES * 0.5))
    raw = cached(
        "3dep.tif",
        "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage",
        dict(
            bbox=",".join(f"{n:.9f}" for n in bbox),
            bboxSR=4326,
            imageSR=4326,
            size=",".join(map(str, size)),
            format="tiff",
            pixelType="F32",
            interpolation="RSP_BilinearInterpolation",
            renderingRule='{"rasterFunction":"None"}',
            adjustAspectRatio="false",
            f="image",
        ),
    )
    dem = np.array(Image.open(BytesIO(raw)))
    if dem.shape != size[::-1] or not np.isfinite(dem).all() or dem.max() > 32 or dem.min() < -20:
        raise ValueError("Check the source survey and extent.")
    return dem


def generate(geo):
    dem = sample()
    land = union_all([Polygon(r[0], r[1:]) for r in geo["land"]])
    prepare(land)
    rows, cols = np.indices(dem.shape)
    dry = contains_xy(land, X0 + RES * cols, Z0 + RES * rows)
    to_water = ndi.distance_transform_edt(dry) * RES
    stride = STEP // RES
    sub = np.s_[::stride, ::stride]
    z, x = Z0 + RES * rows[sub], X0 + RES * cols[sub]
    # Subtract a tidal datum and filter out isolated rocks and surface noise.
    h = np.maximum(0, ndi.gaussian_filter(dem, 2.2)[sub] - 1.22) * 0.83
    cap = np.maximum(0, to_water[sub] - 10) * 0.080
    h = np.minimum(h, cap)
    # Keep our pier foundations and their crosswalks at the same elevation.
    coast = union_all(
        [
            LineString(geo["boardwalk"]).buffer(21),
            LineString([(415, 535), (462, 535)]).buffer(25),
            LineString([(67, 860), (77, 909)]).buffer(28),
        ]
    )
    cap[contains_xy(coast, x, z)] = 0
    # Buildings at a gameplay site share a level slab. The surrounding
    # heights are smoothly blended into the natural grade.
    pads = []
    for key, (cx, cz, angle, w, d) in SITES.items():
        area = oriented(cx, cz, angle, w, d).buffer(16.6)
        mask = contains_xy(area, x, z)
        target = float(np.percentile(h[mask], 38))
        if key == "diner":
            target = 0
        if key in ("yard", "depot"):
            target = 0.94
        if key == "court":
            target = 1.89
        pads.append((mask, target))
    pads.append((contains_xy(oriented(242, -602, 0.182, 105, 49).buffer(16.8), x, z), 2.36))
    # Lower abrupt banks before smoothing, leaving the underlying changes
    # of elevation intact on the approach to the Point.
    homes = union_all([oriented(*entry).buffer(3.5, quad_segs=2) for entry in geo["cottages"]])
    homezone = contains_xy(homes, x, z)
    grades = np.where(homezone, 0.272, 0.62)
    for j in range(32):
        h = np.minimum(h, cap)
        for mask, target in pads:
            h[mask] = target
        lo, hi = ndi.minimum_filter(h, 3), ndi.maximum_filter(h, 3)
        h = np.maximum(np.minimum(h, lo + grades), np.minimum((lo + hi) * 0.5, hi - grades))
        h = ndi.gaussian_filter(h, 0.525 if j < 5 else 0.352)
    h = np.minimum(h, cap)
    for mask, target in pads:
        h[mask] = target
    cm = np.rint(h * 100).astype("int16")
    cm[cm < 3] = 0
    return dict(
        x=X0, z=Z0, step=STEP, width=h.shape[1], height=h.shape[0], cm=cm.ravel().tolist()
    )


if __name__ == "__main__":
    geo = json.loads((ROOT / "src/groton.json").read_text())
    data = generate(geo)
    (ROOT / "src/terrain.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print("survey", data["width"], data["height"], "peak (cm)", max(data["cm"]))
