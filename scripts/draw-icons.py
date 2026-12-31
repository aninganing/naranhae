"""앱 아이콘과 네이티브 초기 화면 그림을 그린다: 살짝 겹친 파랑과 살구 원. 실행: python3 scripts/draw-icons.py"""
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SAMPLES = 4

WHITE = (255, 255, 255)
# (왼쪽 원, 오른쪽 원, 겹친 부분)
# 아이콘: theme/colors.ts의 personColors.host.mid, guest.mid와 둘이 겹친 색
ICON = ((0x8F, 0xAE, 0xDD), (0xEB, 0xB3, 0x9C), (0xB4, 0x9C, 0xB6))
# 초기 화면: public/index.html과 같은 personColors.host.bg, guest.bg, colors.overlap
SPLASH = ((0xEA, 0xF0, 0xFA), (0xFB, 0xEF, 0xE9), (0xD9, 0xD3, 0xE2))

# Android 단색 아이콘: 폰이 투명도만 보고 테마 색을 입힌다. 겹친 곳을 더 진하게 해서 두 원이 보이게 한다.
MONO_ALPHA = (150, 150, 255)

# 한 변을 1로 본 원의 반지름과 중심 사이 거리의 절반
ICON_SHAPE = (0.235, 0.165)
# Android는 그림의 가운데 72/108만 폰마다 다른 모양으로 잘라 보여 준다. 보이는 크기가 다른 아이콘과 같게 줄인다.
ANDROID_SHAPE = (0.235 * 72 / 108, 0.165 * 72 / 108)
# public/index.html의 그림과 같은 비율. 폭 264에 반지름 74, 중심 사이 112
SPLASH_SHAPE = (74 / 264, 56 / 264)


def color_at(x: float, y: float, colors, shape, back):
    left, right, overlap = colors
    radius, offset = shape
    in_left = (x - 0.5 + offset) ** 2 + (y - 0.5) ** 2 <= radius**2
    in_right = (x - 0.5 - offset) ** 2 + (y - 0.5) ** 2 <= radius**2
    return overlap if in_left and in_right else left if in_left else right if in_right else back


def draw(size: int, path: str, colors=ICON, shape=ICON_SHAPE, back=WHITE):
    channels = len(back)
    steps = [(i + 0.5) / SAMPLES for i in range(SAMPLES)]
    rows = bytearray()
    for py in range(size):
        rows.append(0)
        for px in range(size):
            points = [color_at((px + sx) / size, (py + sy) / size, colors, shape, back) for sy in steps for sx in steps]
            rows += bytes(round(sum(c[i] for c in points) / len(points)) for i in range(channels))

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))

    # 색상 종류 2는 투명 채널이 없는 RGB, 6은 있는 RGBA다. 단색 아이콘만 투명하게 그린다. 아이콘이 투명하면 아이폰이 검은 바탕을 넣고,
    # 초기 화면 그림이 투명하면 Expo가 크기를 줄일 때 원 둘레에 회색 테두리가 생긴다.
    header = struct.pack('>IIBBBBB', size, size, 8, 6 if channels == 4 else 2, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b'')
    (ROOT / path).write_bytes(png)


draw(180, 'public/apple-touch-icon.png')
draw(192, 'public/icon-192.png')
draw(512, 'public/icon-512.png')
draw(48, 'assets/images/favicon.png')
draw(1024, 'assets/images/icon.png')
draw(1024, 'assets/images/splash-icon.png', SPLASH, SPLASH_SHAPE)
draw(1024, 'assets/images/android-icon-foreground.png', shape=ANDROID_SHAPE)
draw(
    1024,
    'assets/images/android-icon-monochrome.png',
    [(0, 0, 0, alpha) for alpha in MONO_ALPHA],
    ANDROID_SHAPE,
    (0, 0, 0, 0),
)
