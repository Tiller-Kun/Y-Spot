"""One-off: blur the faces in the bundled Y Smart Space photo (spot 'y-smart-space').

Reads the clean original from assets/spots/unblurred/ (git-ignored, never bundled) and writes the
two files the app uses:
  assets/spots/originals/y-smart-space.jpg  full photo: spot detail header and full-screen viewer
  assets/spots/y-smart-space.jpg            288x432 crop: home-screen SpotCard thumbnail

Each face gets a Gaussian blur inside an ellipse fitted to it, with a feathered edge, and the blur
strength scales with the face size (small faces in the background only need a light blur).
Faces were located by hand on the 1600x1200 original and checked one by one. People whose face
isn't visible (seen from behind, or inside a hood) are left alone, and so is the background.

Run from the repo root (needs Pillow: pip install pillow):
  python3 scripts/blur-y-smart-space.py
"""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'assets/spots/unblurred/y-smart-space.jpg'
FULL_OUT = ROOT / 'assets/spots/originals/y-smart-space.jpg'
THUMB_OUT = ROOT / 'assets/spots/y-smart-space.jpg'

# Thumbnail: a 2:3 region around the left desk, then 3x the 96x144 card thumbnail.
THUMB_BOX = (300, 480, 700, 1080)
THUMB_SIZE = (288, 432)

# (centre x, centre y, half-width, half-height) of each visible face, in original pixels.
FACES = [
    # Round table in the middle.
    (860, 578, 24, 28),  # man with glasses, profile
    (1012, 573, 24, 28),  # laughing man, facing the camera
    (1137, 563, 20, 27),  # man in black, profile facing left
    (974, 596, 17, 20),  # man in navy, turned away: visible cheek
    # Left desk.
    (531, 626, 18, 22),  # person looking down at the desk
    # Upper gallery, far in the background.
    (496, 344, 7, 9),
    (571, 347, 7, 9),
    (827, 349, 7, 9),
    (875, 350, 7, 9),
    (933, 350, 7, 9),
]

PADDING = 1.15  # ellipse 15% larger than the face
FEATHER = 0.15  # edge softness, as a share of the face's half-height


def blur_face(img: Image.Image, cx: int, cy: int, rx: int, ry: int) -> None:
    # Strong enough to hide a face but no stronger: about a fifth of the face height.
    sigma = max(2.5, 0.4 * ry)
    feather = max(1.5, FEATHER * ry)
    ex, ey = rx * PADDING, ry * PADDING
    margin = int(ex + ey + 3 * sigma + 3 * feather)
    box = (max(cx - margin, 0), max(cy - margin, 0), min(cx + margin, img.width), min(cy + margin, img.height))

    region = img.crop(box)
    blurred = region.filter(ImageFilter.GaussianBlur(sigma))
    # Ellipse mask, grown by the feather so the face itself is fully covered, then softened.
    mask = Image.new('L', region.size, 0)
    ox, oy = cx - box[0], cy - box[1]
    ImageDraw.Draw(mask).ellipse((ox - ex - feather, oy - ey - feather, ox + ex + feather, oy + ey + feather), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(feather))
    img.paste(Image.composite(blurred, region, mask), box[:2])


def main() -> None:
    img = Image.open(SOURCE).convert('RGB')
    original = img.copy()
    for face in FACES:
        blur_face(img, *face)

    changed = ImageChops.difference(original, img).getbbox()
    print(f'Blurred {len(FACES)} faces (changed area: {changed}).')

    img.save(FULL_OUT, 'JPEG', quality=80, optimize=True, progressive=True)
    img.crop(THUMB_BOX).resize(THUMB_SIZE, Image.LANCZOS).save(THUMB_OUT, 'JPEG', quality=80, optimize=True, progressive=True)
    print(f'Wrote {FULL_OUT.relative_to(ROOT)} {img.size} and {THUMB_OUT.relative_to(ROOT)} {THUMB_SIZE}.')


if __name__ == '__main__':
    main()
