from datetime import date
from math import cos, radians
from pathlib import Path
from threading import BoundedSemaphore, Lock
from concurrent.futures import Future
from hashlib import sha256
import rasterio
import webbrowser

from flask import Flask, request, send_from_directory
from matplotlib import image
import numpy as np
from Backend.Cities import CITIES, TOP_1000_CITIES
from Backend.Comparator import Comparator
from Backend.ImageSearcher import ImageSearcher

root = Path(__file__).resolve().parents[1]
dist = root / "frontend" / "dist"
cache = root / ".greencheck-cache"
app = Flask(__name__, static_folder=str(dist / "assets"), static_url_path="/assets")
slots = BoundedSemaphore(2)
areas = dict(CITIES)
for place in TOP_1000_CITIES:
    name, lat, lon = place["name"], place["lat"], place["lon"]
    if name in CITIES:
        area = CITIES[name]
        if area["lat"][0] <= lat <= area["lat"][1] and area["lon"][0] <= lon <= area["lon"][1]:
            continue
    dy = 12 / 111.32
    dx = dy / cos(radians(lat))
    key = f"{name}, {place['country']}"
    areas[key] = dict(city=key, lat=(lat-dy, lat+dy), lon=(lon-dx, lon+dx))


@app.get("/")
def home():
    return send_from_directory(dist, "index.html")


@app.get("/api/cities")
def cities():
    return [dict(name=name, sample=name not in CITIES) for name in sorted(areas)]


@app.get("/api/maps/<key>/<layer>")
def maps(key, layer):
    if layer not in ("before", "after", "change") or not key.isdecimal():
        return "Unknown map", 404
    return send_from_directory(cache / key, layer + ".png", max_age=86400)


pending = {}
guard = Lock()


def map_key(name, start, end, season):
    identity = repr((areas[name], start, end, season, 1)).encode()
    return str(int(sha256(identity).hexdigest()[:24], 16))


def ready(folder):
    return all((folder / f"{layer}.png").is_file() for layer in ("before", "after", "change"))


@app.get("/api/bank")
def bank():
    start = request.args.get("start", type=int)
    end = request.args.get("end", type=int)
    season = request.args.get("season")
    saved = {path.name for path in cache.glob("*") if ready(path)}
    return {name: key for name in areas if (key := map_key(name, start, end, season)) in saved}


@app.post("/api/compare")
def compare():
    data = request.get_json()
    name, season = data.get("name"), data.get("season")
    start, end = data.get("start"), data.get("end")
    if (name not in areas or season not in ("spring", "summer", "autumn", "winter")
            or type(start) != int or type(end) != int or not 1990 <= start < end <= date.today().year):
        return "Choose a city and two years in chronological order.", 400
    key = map_key(name, start, end, season)
    with guard:
        if ready(cache / key):
            return dict(key=key)
        job = pending.get(key)
        owner = job is None
        if owner:
            pending[key] = job = Future()
    if not owner:
        return job.result()
    try:
        result = generate(key, name, start, end, season)
        job.set_result(result)
        return result
    except Exception as exc:
        job.set_exception(exc)
        raise
    finally:
        with guard:
            pending.pop(key, None)


def generate(key, name, start, end, season):
    folder = cache / key
    if not slots.acquire(blocking=False):
        return "Two searches are already processing. Please retry shortly.", 409
    try:
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_TIMEOUT="60"):
            search = ImageSearcher(str(start), str(end), season, areas[name])
        old, new = search.getProcessedImgs()
        comparator = Comparator(old, new)
        before = comparator.calculateNDVI(*old)[0]
        after = comparator.calculateNDVI(*new)[0]
        delta = after - before
        if not np.isfinite(delta).any():
            return "No overlapping data. Try another season.", 422
        folder.mkdir(parents=True, exist_ok=True)
        from tempfile import NamedTemporaryFile
        for layer, values in (("before", before), ("after", after), ("change", delta)):
            change = layer == "change"
            with NamedTemporaryFile(dir=folder, delete=False) as tmp:
                image.imsave(tmp, values, format="png", cmap="RdYlGn" if change else "YlGn",
                             vmin=-.4 if change else 0, vmax=.4 if change else .9)
            Path(tmp.name).replace(folder / (layer + ".png"))
        return dict(key=key)
    except Exception:
        app.logger.exception("Comparison failed")
        return "Could not assemble five scenes for each year. Try another season or check your connection.", 502
    finally:
        slots.release()


if __name__ == "__main__":
    from werkzeug.serving import make_server
    server = make_server("127.0.0.1", 5050, app, threaded=True)
    print("GreenCheck is running at http://127.0.0.1:5050. Press Ctrl+C to stop.")
    webbrowser.open("http://127.0.0.1:5050")
    server.serve_forever()
