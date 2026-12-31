"""앱 아이콘을 그린다: 흰 바탕에 살짝 겹친 파랑과 살구 원. 실행: python3 scripts/draw-icons.py"""
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WHITE = (255, 255, 255)
# theme/colors.ts의 personColors.host.mid, guest.mid와 둘이 겹친 색
HOST, GUEST, OVERLAP = (0x8F, 0xAE, 0xDD), (0xEB, 0xB3, 0x9C), (0xB4, 0x9C, 0xB6)
# 한 변을 1로 본 원의 반지름과 중심 사이 거리의 절반
RADIUS, OFFSET = 0.235, 0.165
SAMPLES = 4


def color_at(x: float, y: float):
    host = (x - 0.5 + OFFSET) ** 2 + (y - 0.5) ** 2 <= RADIUS**2
    guest = (x - 0.5 - OFFSET) ** 2 + (y - 0.5) ** 2 <= RADIUS**2
    return OVERLAP if host and guest else HOST if host else GUEST if guest else WHITE


def draw(size: int, path: str):
    steps = [(i + 0.5) / SAMPLES for i in range(SAMPLES)]
    rows = bytearray()
    for py in range(size):
        rows.append(0)
        for px in range(size):
            points = [color_at((px + sx) / size, (py + sy) / size) for sy in steps for sx in steps]
            rows += bytes(round(sum(c[i] for c in points) / len(points)) for i in range(3))

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))

    # 색상 종류 2는 투명 채널이 없는 RGB다. 투명하면 아이폰이 검은 바탕을 넣는다.
    header = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b'')
    (ROOT / path).write_bytes(png)


draw(180, 'public/apple-touch-icon.png')
draw(192, 'public/icon-192.png')
draw(512, 'public/icon-512.png')
draw(48, 'assets/images/favicon.png')
