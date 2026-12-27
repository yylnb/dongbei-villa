"""Read the supplementary second-floor video and preserve timestamped evidence."""
import json
from pathlib import Path

import cv2
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[2]
source = root / "别墅视频（二楼拍摄）.mp4"
output = root / "villa-site" / "docs" / "frames" / "second-floor"
output.mkdir(parents=True, exist_ok=True)
video = cv2.VideoCapture(str(source))
fps = video.get(cv2.CAP_PROP_FPS)
duration = video.get(cv2.CAP_PROP_FRAME_COUNT) / fps
times = list(range(13))
sheet = Image.new("RGB", (300 * 7, 564 * 2), "#e9eeee")
for index, second in enumerate(times):
    video.set(cv2.CAP_PROP_POS_MSEC, second * 1000)
    ok, frame = video.read()
    if not ok:
        raise RuntimeError(f"Unable to decode frame at {second}s")
    image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    image.thumbnail((720, 1280))
    image.save(output / f"{second:03d}s.jpg", quality=90)
    image.thumbnail((294, 524))
    x, y = (index % 7) * 300, (index // 7) * 564
    sheet.paste(image, (x, y + 28))
    ImageDraw.Draw(sheet).text((x + 8, y + 7), f"{second:02d}s", fill="#18352f")
sheet.save(output / "contact-sheet.jpg", quality=92)
video.release()
print(json.dumps({"fps": fps, "duration": duration, "sheet": str(output / "contact-sheet.jpg")}))
