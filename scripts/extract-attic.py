"""Extract late-video evidence, preserving the original recording."""
from pathlib import Path
import cv2
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[2]
output = root / "villa-site" / "docs" / "frames" / "third-floor"
output.mkdir(parents=True, exist_ok=True)
video = cv2.VideoCapture(str(root / "别墅内视频.mp4"))
times = list(range(76, 127, 2))
sheet = Image.new("RGB", (1200, 6 * 250), "#eef0ef")
for index, second in enumerate(times):
    video.set(cv2.CAP_PROP_POS_MSEC, second * 1000)
    ok, frame = video.read()
    if not ok:
        continue
    image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    image = image.rotate(90, expand=True)
    image.thumbnail((1280, 1280))
    image.save(output / f"{second:03d}s.jpg", quality=94)
    image.thumbnail((235, 220))
    x, y = (index % 5) * 240, (index // 5) * 250
    sheet.paste(image, (x, y + 25))
    ImageDraw.Draw(sheet).text((x + 6, y + 6), f"{second}s", fill="#152e29")
sheet.save(output / "contact-sheet.jpg", quality=94)
video.release()
print(output / "contact-sheet.jpg")
