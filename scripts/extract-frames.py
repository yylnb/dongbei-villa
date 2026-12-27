"""Extract spatial evidence without changing the source video."""
import json
from pathlib import Path

import cv2
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[2]
output = root / "villa-site" / "docs" / "frames"
output.mkdir(parents=True, exist_ok=True)
video = cv2.VideoCapture(str(root / "别墅内视频.mp4"))
times = [0, 5, 10, 15, 20, 30, 38, 44, 49, 54, 59, 64, 69, 74, 79, 84, 89, 94, 99, 104, 109, 114, 119]
sheet = Image.new("RGB", (240 * 6, 454 * 4), "#eef0ef")
for index, second in enumerate(times):
    video.set(cv2.CAP_PROP_POS_MSEC, second * 1000)
    ok, frame = video.read()
    if not ok:
        raise RuntimeError(f"Unable to decode frame at {second}s")
    image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    image.thumbnail((360, 640))
    image.save(output / f"{second:03d}s.jpg", quality=88)
    image.thumbnail((234, 416))
    x, y = (index % 6) * 240, (index // 6) * 454
    sheet.paste(image, (x, y + 26))
    ImageDraw.Draw(sheet).text((x + 8, y + 7), f"{second:03d} seconds", fill="#152e29")
sheet.save(output / "contact-sheet.jpg", quality=90)
print(json.dumps({
    "fps": video.get(cv2.CAP_PROP_FPS),
    "frames": video.get(cv2.CAP_PROP_FRAME_COUNT),
    "contact_sheet": str(output / "contact-sheet.jpg"),
}))
video.release()
