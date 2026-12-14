#!/usr/bin/env python3
"""
NU CONNECT — 2.5D Naresuan University Fountain Plaza Map & Prop Asset Generator
Style: LINE PLAY Pastel Campus Vibe (warm cocoa ink, sunlit pastel cel-shading,
matching the Modular Chibi Avatar in nu-connect-avatar-poc).

Generates:
  - map_bg.png (1600x1000)
  - prop_fountain.png (320x260, RGBA, anchor 0.5, 0.78)
  - prop_uno_table.png (260x210, RGBA, anchor 0.5, 0.78)
  - prop_study_gazebo.png (300x260, RGBA, anchor 0.5, 0.80)
  - prop_cafe_booth.png (280x250, RGBA, anchor 0.5, 0.82)
  - prop_tree.png (200x240, RGBA, anchor 0.5, 0.85)
  - map-zones.json (exact shared contract with Dev)
  - preview_campus_composite.png (full 1600x1000 composite + Chibi avatar at spawn)
  - src/*.svg + src/inspection_props.png (QA dark/checker + anchor/collision sheet)
"""

import json
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

SRC_DIR = Path(__file__).resolve().parent
OUT_DIR = SRC_DIR.parent
AVATAR_PREVIEW = OUT_DIR.parent / "nu-connect-avatar-poc/assets/avatar/preview_composite_01.png"

# Warm LINE PLAY ink palette (harmonized with avatar's #4D2F2A)
INK = "#52342C"
INK_SOFT = "#7D5548"
INK_GREEN = "#3D6A46"
INK_WATER = "#3A8EA8"

MAP_ZONES = {
    "world": {"width": 1600, "height": 1000},
    "background": "map_bg.png",
    "spawn": {"x": 800, "y": 640},
    "walkBounds": {"minX": 140, "maxX": 1460, "minY": 310, "maxY": 910},
    "props": [
        {
            "id": "nu_fountain",
            "file": "prop_fountain.png",
            "width": 320,
            "height": 260,
            "x": 800,
            "y": 520,
            "anchor": {"x": 0.5, "y": 0.78},
            "collision": {"rx": 95, "ry": 48},
            "interaction": None,
        },
        {
            "id": "uno_table",
            "file": "prop_uno_table.png",
            "width": 260,
            "height": 210,
            "x": 420,
            "y": 650,
            "anchor": {"x": 0.5, "y": 0.78},
            "collision": {"rx": 78, "ry": 40},
            "interaction": {
                "type": "uno",
                "label": "เล่น UNO Party",
                "radius": 145,
            },
        },
        {
            "id": "study_gazebo",
            "file": "prop_study_gazebo.png",
            "width": 300,
            "height": 260,
            "x": 1180,
            "y": 540,
            "anchor": {"x": 0.5, "y": 0.80},
            "collision": {"rx": 90, "ry": 46},
            "interaction": {
                "type": "quick_match",
                "label": "หาเพื่อนติว / Quick Match",
                "radius": 160,
            },
        },
        {
            "id": "cafe_booth",
            "file": "prop_cafe_booth.png",
            "width": 280,
            "height": 250,
            "x": 1190,
            "y": 780,
            "anchor": {"x": 0.5, "y": 0.82},
            "collision": {"rx": 82, "ry": 42},
            "interaction": {
                "type": "cafe_coupon",
                "label": "รับคูปองคาเฟ่ท่าโพธิ์",
                "radius": 155,
            },
        },
        {
            "id": "tree_left",
            "file": "prop_tree.png",
            "width": 200,
            "height": 240,
            "x": 240,
            "y": 440,
            "anchor": {"x": 0.5, "y": 0.85},
            "collision": {"rx": 40, "ry": 22},
            "interaction": None,
        },
        {
            "id": "tree_right",
            "file": "prop_tree.png",
            "width": 200,
            "height": 240,
            "x": 1380,
            "y": 440,
            "anchor": {"x": 0.5, "y": 0.85},
            "collision": {"rx": 40, "ry": 22},
            "interaction": None,
        },
    ],
}


def sparkle(cx: float, cy: float, r: float = 6.0, color: str = "#FFFDF5", opacity: float = 0.92) -> str:
    """Four-point LINE PLAY star glint."""
    ir = r * 0.28
    pts = [
        (cx, cy - r),
        (cx + ir, cy - ir),
        (cx + r, cy),
        (cx + ir, cy + ir),
        (cx, cy + r),
        (cx - ir, cy + ir),
        (cx - r, cy),
        (cx - ir, cy - ir),
    ]
    d = "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z"
    return f'<path d="{d}" fill="{color}" opacity="{opacity:.2f}"/>'


def flower_cluster(cx: float, cy: float, petal: str = "#FF9E8A", center: str = "#FFE57F", scale: float = 1.0) -> str:
    """Cute 5-petal pastel daisy/blossom."""
    parts = []
    pr = 4.2 * scale
    dist = 4.0 * scale
    for i in range(5):
        ang = math.radians(i * 72 - 90)
        px = cx + math.cos(ang) * dist
        py = cy + math.sin(ang) * dist
        parts.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{pr:.1f}" fill="{petal}"/>')
    parts.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{2.8 * scale:.1f}" fill="{center}"/>')
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# 1. MAP BACKGROUND (1600x1000)
# ---------------------------------------------------------------------------
def build_map_bg_svg() -> str:
    # Subtle isometric diamond paving lines inside the plaza ellipse/rounded rect
    tile_lines = []
    # Isometric grid inside x: 145..1455, y: 318..905
    step_x = 64
    step_y = 32
    for offset in range(-1200, 1800, step_x):
        # Diagonal down-right (slope 0.5)
        x1, y1 = offset, 310
        x2, y2 = offset + 1200, 910
        tile_lines.append(
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#D7B996" stroke-width="1.4" opacity="0.28"/>'
        )
        # Diagonal down-left (slope -0.5)
        x3, y3 = offset, 310
        x4, y4 = offset - 1200, 910
        tile_lines.append(
            f'<line x1="{x3}" y1="{y3}" x2="{x4}" y2="{y4}" stroke="#D7B996" stroke-width="1.4" opacity="0.28"/>'
        )
    tile_grid_svg = "\n".join(tile_lines)

    # Decorative roof tile rows helper for NU buildings
    def roof_stripes(x_left: float, x_right: float, y_top: float, y_bot: float, count: int = 5) -> str:
        out = []
        for i in range(1, count):
            t = i / count
            y = y_top + (y_bot - y_top) * t
            inset = (1 - t) * 26
            out.append(
                f'<line x1="{x_left + inset:.1f}" y1="{y:.1f}" x2="{x_right - inset:.1f}" y2="{y:.1f}" '
                f'stroke="#BA4B0C" stroke-width="1.4" opacity="0.30"/>'
            )
        return "\n".join(out)

    # Arched campus windows helper
    def window_row(xs, y, w=26, h=42):
        out = []
        for x in xs:
            out.append(f'''
            <g transform="translate({x},{y})">
              <path d="M 0 {h} L 0 12 A {w/2} 12 0 0 1 {w} 12 L {w} {h} Z" fill="url(#glassGrad)" stroke="{INK_SOFT}" stroke-width="1.8"/>
              <path d="M 4 14 L {w-6} 5 L {w-3} 11 L 4 21 Z" fill="#FFFFFF" opacity="0.45"/>
              <line x1="{w/2}" y1="2" x2="{w/2}" y2="{h}" stroke="#FFF7EB" stroke-width="1.6"/>
              <line x1="1" y1="{h*0.58:.1f}" x2="{w-1}" y2="{h*0.58:.1f}" stroke="#FFF7EB" stroke-width="1.6"/>
              <rect x="-3" y="{h-2}" width="{w+6}" height="5" rx="2.5" fill="#F5DEC0" stroke="{INK_SOFT}" stroke-width="1.4"/>
            </g>''')
        return "\n".join(out)

    # Campus globe lamps along the top promenade balustrade (y ~ 292)
    lamp_xs = [180, 395, 625, 975, 1205, 1420]
    lamps_svg = []
    for lx in lamp_xs:
        lamps_svg.append(f'''
        <g transform="translate({lx}, 268)">
          <ellipse cx="0" cy="40" rx="14" ry="5" fill="#4A3654" opacity="0.16"/>
          <rect x="-4" y="14" width="8" height="24" rx="3" fill="#7D5C50" stroke="{INK}" stroke-width="1.6"/>
          <rect x="-7" y="34" width="14" height="6" rx="2.5" fill="#F5DFC3" stroke="{INK}" stroke-width="1.5"/>
          <circle cx="0" cy="4" r="19" fill="url(#lampGlow)"/>
          <circle cx="0" cy="4" r="9.5" fill="#FFFBE8" stroke="{INK_SOFT}" stroke-width="1.8"/>
          <circle cx="-3" cy="1" r="3" fill="#FFFFFF" opacity="0.85"/>
        </g>''')
    lamps_block = "\n".join(lamps_svg)

    # Multi-puff sculpted pastel hedges along upper terrace (organic LINE PLAY style)
    hedge_groups = [
        (56, 290, 1.05), (142, 288, 0.92), (268, 288, 0.96), (344, 290, 0.88),
        (468, 288, 0.98), (546, 290, 0.88), (1054, 290, 0.88), (1132, 288, 0.98),
        (1256, 290, 0.88), (1332, 288, 0.96), (1458, 288, 0.92), (1544, 290, 1.05),
    ]
    bushes_svg = []
    for bx, by, sc in hedge_groups:
        bushes_svg.append(f'''
        <g transform="translate({bx},{by}) scale({sc:.2f})">
          <ellipse cx="0" cy="14" rx="52" ry="12" fill="#4A3654" opacity="0.16"/>
          <!-- Outer unified puff silhouette -->
          <path d="M -46 10 Q -50 -10 -30 -16 Q -22 -30 0 -28 Q 22 -30 30 -16 Q 50 -10 46 10 Q 24 18 0 18 Q -24 18 -46 10 Z"
                fill="url(#bushGrad)" stroke="{INK_GREEN}" stroke-width="2.1" stroke-linejoin="round"/>
          <!-- Sunlit upper-left highlight puffs -->
          <ellipse cx="-18" cy="-12" rx="16" ry="9" fill="#D5F6A4" opacity="0.56" transform="rotate(-10 -18 -12)"/>
          <ellipse cx="10" cy="-14" rx="13" ry="7.5" fill="#D5F6A4" opacity="0.46" transform="rotate(8 10 -14)"/>
          <!-- Soft lower foliage shadow wave -->
          <path d="M -34 8 Q -16 14 0 9 Q 16 14 34 8" fill="none" stroke="#4D9450" stroke-width="2" stroke-linecap="round" opacity="0.48"/>
        </g>''')
    bushes_block = "\n".join(bushes_svg)

    # Flowers tucked safely into outer grass borders & hedge planters (outside walkBounds)
    flower_coords = [
        # Upper hedges
        (95, 285, "#FFB17A", 0.9), (140, 292, "#FF97B3", 0.85), (260, 283, "#FFD972", 0.9),
        (480, 288, "#FFA28B", 0.9), (535, 283, "#FFFDF2", 0.85), (1065, 284, "#FFFDF2", 0.85),
        (1125, 289, "#FFB17A", 0.9), (1345, 284, "#FF97B3", 0.9), (1490, 288, "#FFD972", 0.9),
        # Left lawn margin (x < 120)
        (56, 390, "#FFFDF2", 1.1), (82, 420, "#FFA5B8", 1.0), (48, 455, "#FFB668", 1.0),
        (68, 560, "#FFFDF2", 1.0), (42, 605, "#FF98B0", 1.1), (88, 635, "#FFE078", 0.95),
        (54, 760, "#FFB668", 1.1), (90, 800, "#FFFDF2", 1.0), (48, 860, "#FF9EB8", 1.05),
        # Right lawn margin (x > 1480)
        (1532, 395, "#FFB668", 1.05), (1508, 435, "#FFFDF2", 1.0), (1554, 470, "#FFA5B8", 1.0),
        (1528, 585, "#FFFDF2", 1.0), (1558, 625, "#FFE078", 1.1), (1512, 665, "#FF98B0", 0.95),
        (1542, 770, "#FFB668", 1.05), (1506, 815, "#FFFDF2", 1.0), (1548, 865, "#FFA5B8", 1.05),
        # Bottom lawn border (y > 930)
        (195, 955, "#FFFDF2", 1.1), (240, 968, "#FFB668", 1.0), (310, 952, "#FF98B0", 1.05),
        (465, 962, "#FFE078", 1.0), (535, 954, "#FFFDF2", 1.0), (625, 966, "#FFA5B8", 1.0),
        (985, 964, "#FFB668", 1.05), (1055, 952, "#FFFDF2", 1.0), (1145, 966, "#FF98B0", 1.0),
        (1290, 956, "#FFE078", 1.05), (1365, 968, "#FFFDF2", 1.0), (1415, 952, "#FFB668", 1.0),
    ]
    flowers_block = "\n".join(flower_cluster(x, y, c, "#FFE57F", s) for x, y, c, s in flower_coords)

    # Subtle grass tuft strokes on outer lawns
    tuft_coords = [
        (36, 355), (104, 480), (62, 520), (32, 695), (96, 720), (68, 915),
        (1545, 355), (1496, 510), (1548, 540), (1562, 710), (1498, 740), (1525, 918),
        (155, 958), (385, 965), (580, 948), (1025, 948), (1220, 962), (1450, 958),
    ]
    tufts_block = "\n".join(
        f'<path d="M {x} {y} Q {x-4} {y-10} {x-8} {y-12} M {x} {y} Q {x+1} {y-11} {x+2} {y-14} M {x} {y} Q {x+5} {y-9} {x+9} {y-11}" '
        f'fill="none" stroke="#5EA457" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>'
        for x, y in tuft_coords
    )

    # Low wooden/stone decorative flowerboxes at bottom corners (strictly y > 930)
    # Floating subtle sun sparkles in sky & upper garden
    sparkles_block = "\n".join([
        sparkle(145, 65, 8, "#FFFFFF", 0.85),
        sparkle(490, 48, 6.5, "#FFF9D6", 0.8),
        sparkle(798, 28, 9, "#FFFDF0", 0.9),
        sparkle(1110, 52, 6.5, "#FFF9D6", 0.8),
        sparkle(1465, 72, 8, "#FFFFFF", 0.85),
        sparkle(800, 490, 6, "#FFFDF5", 0.6),
    ])

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <defs>
    <!-- Pastel Sky -->
    <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#AEE4FF"/>
      <stop offset="48%" stop-color="#DDF5FF"/>
      <stop offset="100%" stop-color="#FFF4DF"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx="18%" cy="10%" r="45%">
      <stop offset="0%" stop-color="#FFFBE0" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#FFEBB5" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#FFEBB5" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF3B0" stop-opacity="0.72"/>
      <stop offset="55%" stop-color="#FFE18C" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#FFE18C" stop-opacity="0"/>
    </radialGradient>

    <!-- Distant hills & treeline -->
    <linearGradient id="hillFar" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#C6E8C5"/>
      <stop offset="100%" stop-color="#9ED4A5"/>
    </linearGradient>

    <!-- NU Iconic Orange-Gold Roof -->
    <linearGradient id="nuRoofGrad" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#FFC261"/>
      <stop offset="45%" stop-color="#F68422"/>
      <stop offset="100%" stop-color="#D25A12"/>
    </linearGradient>
    <linearGradient id="nuRoofShade" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E56F1A"/>
      <stop offset="100%" stop-color="#B9480C"/>
    </linearGradient>
    <linearGradient id="goldTrim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF3B5"/>
      <stop offset="55%" stop-color="#F6BE42"/>
      <stop offset="100%" stop-color="#C98018"/>
    </linearGradient>

    <!-- Building cream stone -->
    <linearGradient id="wallCream" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFBF2"/>
      <stop offset="68%" stop-color="#F8EAD4"/>
      <stop offset="100%" stop-color="#E8D2B5"/>
    </linearGradient>
    <linearGradient id="wallWarmShade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F3DFC3"/>
      <stop offset="100%" stop-color="#DFC4A3"/>
    </linearGradient>
    <linearGradient id="glassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#B9EAFF"/>
      <stop offset="55%" stop-color="#84CBEF"/>
      <stop offset="100%" stop-color="#64A9D6"/>
    </linearGradient>

    <!-- Lawn & Foliage -->
    <linearGradient id="lawnGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ACE28D"/>
      <stop offset="50%" stop-color="#90D075"/>
      <stop offset="100%" stop-color="#76BC62"/>
    </linearGradient>
    <radialGradient id="bushGrad" cx="38%" cy="30%" r="68%">
      <stop offset="0%" stop-color="#BCE98D"/>
      <stop offset="58%" stop-color="#80C86B"/>
      <stop offset="100%" stop-color="#58A154"/>
    </radialGradient>

    <!-- Walkable Plaza Stone -->
    <linearGradient id="plazaStone" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF7E7"/>
      <stop offset="52%" stop-color="#FBEBD2"/>
      <stop offset="100%" stop-color="#F1D9B8"/>
    </linearGradient>
    <linearGradient id="plazaCurb" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="100%" stop-color="#E5CCB0"/>
    </linearGradient>
    <radialGradient id="fountainCourt" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#FFF8EB"/>
      <stop offset="72%" stop-color="#FCE4C4"/>
      <stop offset="100%" stop-color="#F4CFA4"/>
    </radialGradient>
    <radialGradient id="unoPatioGrad" cx="50%" cy="45%" r="54%">
      <stop offset="0%" stop-color="#FFF6E5"/>
      <stop offset="76%" stop-color="#F9E1BE"/>
      <stop offset="100%" stop-color="#ECCBA0"/>
    </radialGradient>
    <radialGradient id="studyPatioGrad" cx="50%" cy="45%" r="54%">
      <stop offset="0%" stop-color="#F8FBE9"/>
      <stop offset="75%" stop-color="#E8F0D2"/>
      <stop offset="100%" stop-color="#D6E2BA"/>
    </radialGradient>
    <radialGradient id="cafePatioGrad" cx="50%" cy="45%" r="54%">
      <stop offset="0%" stop-color="#FFF3E5"/>
      <stop offset="75%" stop-color="#FADCC3"/>
      <stop offset="100%" stop-color="#F0C7A8"/>
    </radialGradient>
    <linearGradient id="promenadeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF9EE"/>
      <stop offset="100%" stop-color="#F4DEC0"/>
    </linearGradient>

    <clipPath id="plazaClip">
      <rect x="128" y="306" width="1344" height="612" rx="76" ry="64"/>
    </clipPath>
  </defs>

  <!-- ================= SKY & HORIZON (y: 0..310) ================= -->
  <rect x="0" y="0" width="1600" height="325" fill="url(#skyGrad)"/>
  <rect x="0" y="0" width="1600" height="325" fill="url(#sunGlow)"/>

  <!-- Fluffy LINE PLAY Clouds -->
  <g opacity="0.92">
    <g transform="translate(170, 62)">
      <ellipse cx="0" cy="18" rx="68" ry="20" fill="#FFEBD6"/>
      <circle cx="-26" cy="4" r="24" fill="#FFFFFF"/>
      <circle cx="4" cy="-4" r="30" fill="#FFFFFF"/>
      <circle cx="34" cy="6" r="22" fill="#FFFFFF"/>
      <rect x="-50" y="6" width="102" height="22" rx="11" fill="#FFFFFF"/>
    </g>
    <g transform="translate(520, 44) scale(0.82)">
      <ellipse cx="0" cy="18" rx="68" ry="20" fill="#FFEBD6"/>
      <circle cx="-24" cy="4" r="23" fill="#FFFFFF"/>
      <circle cx="6" cy="-5" r="29" fill="#FFFFFF"/>
      <circle cx="34" cy="6" r="21" fill="#FFFFFF"/>
      <rect x="-48" y="6" width="98" height="22" rx="11" fill="#FFFFFF"/>
    </g>
    <g transform="translate(1110, 56) scale(0.9)">
      <ellipse cx="0" cy="18" rx="70" ry="20" fill="#FFEBD6"/>
      <circle cx="-26" cy="4" r="24" fill="#FFFFFF"/>
      <circle cx="6" cy="-4" r="30" fill="#FFFFFF"/>
      <circle cx="36" cy="6" r="22" fill="#FFFFFF"/>
      <rect x="-50" y="6" width="104" height="22" rx="11" fill="#FFFFFF"/>
    </g>
    <g transform="translate(1430, 74) scale(0.76)">
      <ellipse cx="0" cy="18" rx="65" ry="18" fill="#FFEBD6"/>
      <circle cx="-22" cy="4" r="22" fill="#FFFFFF"/>
      <circle cx="6" cy="-4" r="28" fill="#FFFFFF"/>
      <circle cx="32" cy="6" r="20" fill="#FFFFFF"/>
      <rect x="-46" y="6" width="94" height="20" rx="10" fill="#FFFFFF"/>
    </g>
  </g>

  <!-- Soft distant campus hills & treeline -->
  <path d="M 0 218 Q 220 158 460 198 Q 760 152 1060 192 Q 1340 154 1600 198 L 1600 320 L 0 320 Z" fill="url(#hillFar)" opacity="0.72"/>
  <g fill="#A8DCA0" opacity="0.85">
    <circle cx="32" cy="215" r="38"/>
    <circle cx="510" cy="212" r="36"/>
    <circle cx="545" cy="222" r="30"/>
    <circle cx="1055" cy="222" r="30"/>
    <circle cx="1090" cy="212" r="36"/>
    <circle cx="1568" cy="215" r="38"/>
  </g>

  <!-- ================= NARESUAN UNIVERSITY ORANGE-ROOF BUILDINGS ================= -->

  <!-- LEFT ACADEMIC WING (x: 42..486) -->
  <g id="building-left">
    <!-- Main facade -->
    <rect x="64" y="152" width="400" height="138" rx="6" fill="url(#wallCream)" stroke="{INK}" stroke-width="2.4"/>
    <!-- Subtle floor band & side shadow -->
    <rect x="66" y="210" width="396" height="8" fill="#ECD5B8"/>
    <rect x="444" y="154" width="18" height="134" fill="#E3C7A6" opacity="0.65"/>
    <!-- Decorative columns -->
    <rect x="82" y="154" width="12" height="134" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.2"/>
    <rect x="256" y="154" width="12" height="134" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.2"/>
    <rect x="432" y="154" width="12" height="134" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.2"/>
    <!-- Windows (2 rows) -->
    {window_row([112, 160, 208, 286, 334, 382], 164, 26, 38)}
    {window_row([112, 160, 208, 286, 334, 382], 228, 26, 40)}
    <!-- Iconic NU Tiered Orange Hip Roof -->
    <path d="M 42 158 L 92 98 L 436 98 L 486 158 Z" fill="url(#nuRoofGrad)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    {roof_stripes(52, 476, 102, 154, 5)}
    <!-- Upper ridge crown -->
    <path d="M 122 100 L 154 74 L 374 74 L 406 100 Z" fill="url(#nuRoofGrad)" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <line x1="154" y1="74" x2="374" y2="74" stroke="url(#goldTrim)" stroke-width="4.5" stroke-linecap="round"/>
    <!-- Cream eaves fascia -->
    <rect x="42" y="154" width="444" height="9" rx="4" fill="#FFF6E5" stroke="{INK}" stroke-width="2"/>
  </g>

  <!-- RIGHT STUDENT UNION / LIBRARY WING (x: 1114..1558) -->
  <g id="building-right">
    <rect x="1136" y="152" width="400" height="138" rx="6" fill="url(#wallCream)" stroke="{INK}" stroke-width="2.4"/>
    <rect x="1138" y="210" width="396" height="8" fill="#ECD5B8"/>
    <rect x="1516" y="154" width="18" height="134" fill="#E3C7A6" opacity="0.65"/>
    <rect x="1154" y="154" width="12" height="134" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.2"/>
    <rect x="1328" y="154" width="12" height="134" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.2"/>
    <rect x="1504" y="154" width="12" height="134" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.2"/>
    {window_row([1184, 1232, 1280, 1358, 1406, 1454], 164, 26, 38)}
    {window_row([1184, 1232, 1280, 1358, 1406, 1454], 228, 26, 40)}
    <path d="M 1114 158 L 1164 98 L 1508 98 L 1558 158 Z" fill="url(#nuRoofGrad)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    {roof_stripes(1124, 1548, 102, 154, 5)}
    <path d="M 1194 100 L 1226 74 L 1446 74 L 1478 100 Z" fill="url(#nuRoofGrad)" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <line x1="1226" y1="74" x2="1446" y2="74" stroke="url(#goldTrim)" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="1114" y="154" width="444" height="9" rx="4" fill="#FFF6E5" stroke="{INK}" stroke-width="2"/>
  </g>

  <!-- CENTER GRAND NARESUAN LANDMARK PAVILION (centered x=800) -->
  <g id="building-center">
    <!-- Side colonnade wings -->
    <rect x="540" y="144" width="520" height="152" rx="6" fill="url(#wallCream)" stroke="{INK}" stroke-width="2.6"/>
    <rect x="542" y="206" width="516" height="8" fill="#EAD0B0"/>
    {window_row([568, 616, 956, 1004], 158, 28, 40)}
    {window_row([568, 616, 956, 1004], 224, 28, 44)}

    <!-- Lower sweeping NU orange roof -->
    <path d="M 516 148 L 570 84 L 1030 84 L 1084 148 Z" fill="url(#nuRoofGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    {roof_stripes(526, 1074, 88, 144, 5)}
    <rect x="516" y="144" width="568" height="10" rx="4" fill="#FFF7E9" stroke="{INK}" stroke-width="2.2"/>

    <!-- Center grand portico & arched foyer -->
    <rect x="668" y="138" width="264" height="158" fill="#FFFBF3" stroke="{INK}" stroke-width="2.5"/>
    <!-- Arched entrance arcade (3 warm arches) -->
    <path d="M 692 292 L 692 222 A 28 28 0 0 1 748 222 L 748 292 Z" fill="#C9A88C" stroke="{INK_SOFT}" stroke-width="2"/>
    <path d="M 764 292 L 764 214 A 36 36 0 0 1 836 214 L 836 292 Z" fill="#B58E72" stroke="{INK}" stroke-width="2.2"/>
    <path d="M 776 292 L 776 226 A 24 24 0 0 1 824 226 L 824 292 Z" fill="url(#glassGrad)" opacity="0.88"/>
    <path d="M 852 292 L 852 222 A 28 28 0 0 1 908 222 L 908 292 Z" fill="#C9A88C" stroke="{INK_SOFT}" stroke-width="2"/>
    <!-- Portico columns -->
    <rect x="676" y="142" width="14" height="150" rx="3" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.6"/>
    <rect x="748" y="142" width="14" height="150" rx="3" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.6"/>
    <rect x="838" y="142" width="14" height="150" rx="3" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.6"/>
    <rect x="910" y="142" width="14" height="150" rx="3" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.6"/>

    <!-- Entrance marble steps descending from NU Plaza archway -->
    <rect x="742" y="286" width="116" height="8" rx="3" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.5"/>
    <rect x="730" y="294" width="140" height="8" rx="3" fill="#F8EBD6" stroke="{INK_SOFT}" stroke-width="1.5"/>
    <rect x="718" y="302" width="164" height="8" rx="3" fill="#EED8BC" stroke="{INK_SOFT}" stroke-width="1.5"/>

    <!-- Subtle warm campus plaque above center arch -->
    <rect x="720" y="154" width="160" height="28" rx="14" fill="url(#nuRoofGrad)" stroke="{INK}" stroke-width="2"/>
    <rect x="724" y="158" width="152" height="20" rx="10" fill="none" stroke="#FFF4CE" stroke-width="1.4" opacity="0.85"/>
    <text x="800" y="172.5" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="800" letter-spacing="1.4" fill="#FFFDF5">NU PLAZA</text>

    <!-- Grand Thai-Modern Tiered Orange Pediment Roof & Spire -->
    <path d="M 642 142 L 800 50 L 958 142 Z" fill="url(#nuRoofGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 664 138 L 800 62 L 936 138 Z" fill="#FFF7E7" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <!-- Decorative golden gable rays & clock medallion -->
    <path d="M 678 134 L 800 72 L 922 134 Z" fill="#FDE6C4" opacity="0.72"/>
    <circle cx="800" cy="108" r="20" fill="url(#goldTrim)" stroke="{INK}" stroke-width="2"/>
    <circle cx="800" cy="108" r="15" fill="#FFFDF6" stroke="{INK_SOFT}" stroke-width="1.4"/>
    <line x1="800" y1="108" x2="800" y2="98" stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="800" y1="108" x2="808" y2="111" stroke="#F58220" stroke-width="2" stroke-linecap="round"/>
    <circle cx="800" cy="108" r="2.2" fill="{INK}"/>
    <!-- Golden roof finial spire -->
    <path d="M 792 52 L 800 22 L 808 52 Z" fill="url(#goldTrim)" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="800" cy="48" r="5" fill="#FFF5C4" stroke="{INK}" stroke-width="1.6"/>
  </g>

  <!-- ================= CAMPUS LAWN & PLAZA GROUND (y: 285..1000) ================= -->
  <!-- Full pastel emerald-mint campus lawn -->
  <rect x="0" y="286" width="1600" height="714" fill="url(#lawnGrad)"/>

  <!-- Subtle sunlit mowing stripes on outer lawns -->
  <g opacity="0.16" fill="#E8FFBF">
    <rect x="0" y="320" width="1600" height="44"/>
    <rect x="0" y="420" width="1600" height="44"/>
    <rect x="0" y="520" width="1600" height="44"/>
    <rect x="0" y="620" width="1600" height="44"/>
    <rect x="0" y="720" width="1600" height="44"/>
    <rect x="0" y="820" width="1600" height="44"/>
    <rect x="0" y="920" width="1600" height="44"/>
  </g>

  <!-- Low Cream Campus Promenade Balustrade & Hedge Strip (y: 280..312) -->
  <rect x="0" y="282" width="1600" height="24" fill="#F5E5CC" stroke="{INK_SOFT}" stroke-width="2"/>
  <rect x="0" y="282" width="1600" height="7" fill="#FFFBF2"/>
  <!-- Bushes & Lamps framing the upper plaza edge -->
  {bushes_block}
  {lamps_block}

  <!-- ================= WALKABLE ISOMETRIC PLAZA (x: 128..1472, y: 306..918) ================= -->
  <!-- Soft outer curb drop shadow -->
  <rect x="122" y="312" width="1356" height="614" rx="80" ry="66" fill="#4A3654" opacity="0.15"/>
  <!-- Outer Cream Stone Curb -->
  <rect x="122" y="302" width="1356" height="620" rx="80" ry="66" fill="url(#plazaCurb)" stroke="{INK_SOFT}" stroke-width="2.6"/>
  <!-- Inner Sunlit Sandstone Plaza -->
  <rect x="132" y="310" width="1336" height="604" rx="72" ry="60" fill="url(#plazaStone)" stroke="#DFC3A2" stroke-width="2"/>

  <!-- Clipped plaza surface inlays & isometric tile pattern -->
  <g clip-path="url(#plazaClip)">
    <!-- Subtle warm isometric diamond paving grid -->
    {tile_grid_svg}

    <!-- Subtle warm paths connecting Fountain Center (800,520) to 3 interactive zones & Spawn -->
    <!-- Path to UNO Party Zone (420, 650) -->
    <path d="M 740 545 Q 580 578 420 650" fill="none" stroke="#FFF9EE" stroke-width="74" stroke-linecap="round" opacity="0.65"/>
    <path d="M 740 545 Q 580 578 420 650" fill="none" stroke="#EBCFA9" stroke-width="64" stroke-linecap="round" opacity="0.28"/>

    <!-- Path to Study Gazebo (1180, 540) -->
    <path d="M 860 525 Q 1020 528 1180 540" fill="none" stroke="#FFF9EE" stroke-width="72" stroke-linecap="round" opacity="0.65"/>
    <path d="M 860 525 Q 1020 528 1180 540" fill="none" stroke="#EBCFA9" stroke-width="62" stroke-linecap="round" opacity="0.28"/>

    <!-- Path to Tha Pho Cafe Booth (1190, 780) -->
    <path d="M 855 570 Q 1025 660 1190 780" fill="none" stroke="#FFF9EE" stroke-width="74" stroke-linecap="round" opacity="0.65"/>
    <path d="M 855 570 Q 1025 660 1190 780" fill="none" stroke="#EBCFA9" stroke-width="64" stroke-linecap="round" opacity="0.28"/>

    <!-- Center South Welcome Promenade through Spawn (800, 640) -->
    <path d="M 718 550 L 882 550 L 920 920 L 680 920 Z" fill="url(#promenadeGrad)" opacity="0.72"/>
    <line x1="718" y1="550" x2="680" y2="920" stroke="#DFC09B" stroke-width="2" opacity="0.6"/>
    <line x1="882" y1="550" x2="920" y2="920" stroke="#DFC09B" stroke-width="2" opacity="0.6"/>

    <!-- Soft welcome compass medallion near Spawn (800, 648) — ultra-light so avatar pops! -->
    <ellipse cx="800" cy="648" rx="88" ry="38" fill="#FFFDF8" stroke="#E9CEA9" stroke-width="2" opacity="0.78"/>
    <ellipse cx="800" cy="648" rx="68" ry="28" fill="none" stroke="#F4B26B" stroke-width="1.6" stroke-dasharray="6 6" opacity="0.55"/>

    <!-- CENTRAL FOUNTAIN MEDALLION at (800, 520) -->
    <ellipse cx="800" cy="520" rx="188" ry="92" fill="#E8C7A0" opacity="0.45"/>
    <ellipse cx="800" cy="520" rx="176" ry="86" fill="url(#fountainCourt)" stroke="#D9AE82" stroke-width="2.4"/>
    <ellipse cx="800" cy="520" rx="156" ry="75" fill="none" stroke="#F59F53" stroke-width="3" stroke-dasharray="14 8" opacity="0.48"/>
    <ellipse cx="800" cy="520" rx="134" ry="64" fill="#FFF8EB" stroke="#E4C199" stroke-width="1.8"/>

    <!-- UNO PARTY ZONE PATIO at (420, 650) -->
    <ellipse cx="420" cy="650" rx="154" ry="78" fill="url(#unoPatioGrad)" stroke="#DDB88E" stroke-width="2.2"/>
    <ellipse cx="420" cy="650" rx="136" ry="67" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="10 8" opacity="0.65"/>

    <!-- STUDY GAZEBO PATIO at (1180, 540) -->
    <ellipse cx="1180" cy="540" rx="156" ry="78" fill="url(#studyPatioGrad)" stroke="#C2D49E" stroke-width="2.2"/>
    <ellipse cx="1180" cy="540" rx="138" ry="67" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="10 8" opacity="0.62"/>

    <!-- THA PHO CAFE TERRACE at (1190, 780) -->
    <ellipse cx="1190" cy="780" rx="154" ry="78" fill="url(#cafePatioGrad)" stroke="#E4B591" stroke-width="2.2"/>
    <ellipse cx="1190" cy="780" rx="136" ry="67" fill="none" stroke="#FFFBF5" stroke-width="2" stroke-dasharray="10 8" opacity="0.68"/>

    <!-- Soft ornamental garden rings around tree_left (240, 440) and tree_right (1380, 440) -->
    <ellipse cx="240" cy="442" rx="64" ry="30" fill="#B5E28E" stroke="#DFC3A2" stroke-width="2.4"/>
    <ellipse cx="240" cy="442" rx="54" ry="24" fill="#9BD67B"/>
    <ellipse cx="1380" cy="442" rx="64" ry="30" fill="#B5E28E" stroke="#DFC3A2" stroke-width="2.4"/>
    <ellipse cx="1380" cy="442" rx="54" ry="24" fill="#9BD67B"/>

    <!-- Subtle ornamental paving inlays in lower-left open promenade to balance composition -->
    <ellipse cx="420" cy="832" rx="54" ry="22" fill="#FFFDF8" stroke="#E7CBA5" stroke-width="1.8" opacity="0.62"/>
    <ellipse cx="420" cy="832" rx="36" ry="14" fill="none" stroke="#F4B26B" stroke-width="1.4" stroke-dasharray="5 5" opacity="0.45"/>

    <!-- Subtle warm corner flower planters tucked cleanly at plaza outer corners (outside main walk paths) -->
    <ellipse cx="180" cy="870" rx="44" ry="20" fill="#9BD67B" stroke="#DFC3A2" stroke-width="2"/>
    <ellipse cx="1420" cy="870" rx="44" ry="20" fill="#9BD67B" stroke="#DFC3A2" stroke-width="2"/>
  </g>

  <!-- Corner planter flowers -->
  {flower_cluster(168, 868, "#FFB668", "#FFE57F", 0.9)}
  {flower_cluster(192, 872, "#FF9EB8", "#FFE57F", 0.85)}
  {flower_cluster(1408, 868, "#FF9EB8", "#FFE57F", 0.9)}
  {flower_cluster(1432, 872, "#FFB668", "#FFE57F", 0.85)}

  <!-- Outer Lawn Tufts & Pastel Flowers -->
  {tufts_block}
  {flowers_block}

  <!-- Foreground Decorative Multi-Puff Campus Bushes at Very Bottom Corners (y > 935, outside walkBounds) -->
  <g opacity="0.96">
    <g transform="translate(88, 968)">
      <path d="M -86 24 Q -92 -12 -54 -22 Q -36 -44 0 -40 Q 38 -42 54 -18 Q 88 -10 86 24 Z"
            fill="url(#bushGrad)" stroke="{INK_GREEN}" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="-26" cy="-16" rx="28" ry="14" fill="#D4F6A2" opacity="0.52" transform="rotate(-10 -26 -16)"/>
      <ellipse cx="22" cy="-14" rx="22" ry="11" fill="#D4F6A2" opacity="0.42" transform="rotate(8 22 -14)"/>
      {flower_cluster(-36, -6, "#FFB668", "#FFF5B8", 1.05)}
      {flower_cluster(18, -12, "#FF9EB8", "#FFF5B8", 1.0)}
    </g>
    <g transform="translate(1512, 968)">
      <path d="M -86 24 Q -88 -10 -54 -18 Q -38 -42 0 -40 Q 36 -44 54 -22 Q 92 -12 86 24 Z"
            fill="url(#bushGrad)" stroke="{INK_GREEN}" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="-22" cy="-14" rx="22" ry="11" fill="#D4F6A2" opacity="0.48" transform="rotate(-8 -22 -14)"/>
      <ellipse cx="26" cy="-16" rx="28" ry="14" fill="#D4F6A2" opacity="0.44" transform="rotate(10 26 -16)"/>
      {flower_cluster(-18, -12, "#FF9EB8", "#FFF5B8", 1.0)}
      {flower_cluster(36, -6, "#FFB668", "#FFF5B8", 1.05)}
    </g>
  </g>

  <!-- Dreamy sunlit corner wash & sparkles -->
  <ellipse cx="180" cy="120" rx="420" ry="240" fill="#FFF7D6" opacity="0.16"/>
  {sparkles_block}
</svg>'''


# ---------------------------------------------------------------------------
# 2. PROP: NU FOUNTAIN (320x260, anchor 0.5, 0.78 -> (160, 203))
# ---------------------------------------------------------------------------
def build_prop_fountain_svg() -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="320" height="260" viewBox="0 0 320 260">
  <defs>
    <radialGradient id="fShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4A3654" stop-opacity="0.34"/>
      <stop offset="68%" stop-color="#5E4969" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#5E4969" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="stoneWall" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFF9EE"/>
      <stop offset="35%" stop-color="#F7E8D4"/>
      <stop offset="78%" stop-color="#E4CEB5"/>
      <stop offset="100%" stop-color="#D2B69B"/>
    </linearGradient>
    <linearGradient id="stoneRim" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="62%" stop-color="#F6E6D1"/>
      <stop offset="100%" stop-color="#DEC5A8"/>
    </linearGradient>
    <radialGradient id="poolWater" cx="44%" cy="38%" r="58%">
      <stop offset="0%" stop-color="#B9F6FF"/>
      <stop offset="48%" stop-color="#76DCF0"/>
      <stop offset="100%" stop-color="#46B4D1"/>
    </radialGradient>
    <linearGradient id="waterFall" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#A8F2FF" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#6DD6EE" stop-opacity="0.58"/>
    </linearGradient>
    <linearGradient id="nuGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF5B8"/>
      <stop offset="48%" stop-color="#FFA93E"/>
      <stop offset="100%" stop-color="#D46014"/>
    </linearGradient>
  </defs>

  <!-- Ground shadow centered near anchor (160, 203) -->
  <ellipse cx="160" cy="212" rx="126" ry="44" fill="url(#fShadow)"/>

  <!-- Base Step Plinth -->
  <ellipse cx="160" cy="208" rx="112" ry="42" fill="#E8D2B7" stroke="{INK}" stroke-width="2.4"/>
  <ellipse cx="160" cy="204" rx="108" ry="39" fill="#FFF7EB"/>

  <!-- Main Circular Basin Outer Wall -->
  <path d="M 58 178 L 58 202 A 102 40 0 0 0 262 202 L 262 178 Z" fill="url(#stoneWall)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <!-- Subtle molded flutes on front wall -->
  <path d="M 88 202 L 88 220 M 120 208 L 120 228 M 200 208 L 200 228 M 232 202 L 232 220" stroke="#C9AD92" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>

  <!-- Basin Top Rim -->
  <ellipse cx="160" cy="178" rx="105" ry="42" fill="url(#stoneRim)" stroke="{INK}" stroke-width="2.6"/>
  <ellipse cx="160" cy="178" rx="91" ry="35" fill="#C9A88C" stroke="{INK_SOFT}" stroke-width="1.6"/>

  <!-- Sparkling Turquoise Pool Water -->
  <ellipse cx="160" cy="181" rx="88" ry="32" fill="url(#poolWater)"/>
  <!-- Concentric water ripples -->
  <ellipse cx="160" cy="182" rx="68" ry="23" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="16 10" opacity="0.72"/>
  <ellipse cx="160" cy="182" rx="46" ry="15" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity="0.82"/>
  <!-- Cute floating lotus/blossom petals -->
  <ellipse cx="104" cy="184" rx="8" ry="4" fill="#9AE08C" stroke="{INK_GREEN}" stroke-width="1.2"/>
  <circle cx="104" cy="182" r="2.8" fill="#FFB3C6"/>
  <ellipse cx="218" cy="186" rx="7" ry="3.6" fill="#9AE08C" stroke="{INK_GREEN}" stroke-width="1.2"/>

  <!-- NU Orange-Gold Emblem Plaque on Front Rim -->
  <circle cx="160" cy="214" r="11" fill="url(#nuGold)" stroke="{INK}" stroke-width="2"/>
  <circle cx="160" cy="214" r="6" fill="#FFF7D6"/>
  <circle cx="160" cy="214" r="2.8" fill="#F58220"/>

  <!-- Lower Pedestal Column -->
  <path d="M 140 176 Q 146 150 144 128 L 176 128 Q 174 150 180 176 A 20 8 0 0 1 140 176 Z" fill="url(#stoneWall)" stroke="{INK}" stroke-width="2.4"/>
  <!-- Foam ring around pedestal base -->
  <ellipse cx="160" cy="177" rx="30" ry="10" fill="#FFFFFF" opacity="0.62"/>

  <!-- Second Tier Fountain Bowl -->
  <path d="M 106 112 Q 116 138 160 140 Q 204 138 214 112 Z" fill="url(#stoneWall)" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
  <ellipse cx="160" cy="112" rx="54" ry="18" fill="url(#stoneRim)" stroke="{INK}" stroke-width="2.4"/>
  <ellipse cx="160" cy="112" rx="45" ry="13.5" fill="url(#poolWater)"/>

  <!-- Water Curtains Overflowing from Upper Bowl into Main Pool -->
  <path d="M 118 119 Q 112 148 116 177" fill="none" stroke="url(#waterFall)" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M 136 125 Q 133 154 136 181" fill="none" stroke="url(#waterFall)" stroke-width="6" stroke-linecap="round"/>
  <path d="M 184 125 Q 187 154 184 181" fill="none" stroke="url(#waterFall)" stroke-width="6" stroke-linecap="round"/>
  <path d="M 202 119 Q 208 148 204 177" fill="none" stroke="url(#waterFall)" stroke-width="6.5" stroke-linecap="round"/>
  <!-- Splash foam puffs in lower pool -->
  <ellipse cx="116" cy="179" rx="11" ry="4.5" fill="#FFFFFF" opacity="0.85"/>
  <ellipse cx="136" cy="184" rx="10" ry="4" fill="#FFFFFF" opacity="0.85"/>
  <ellipse cx="184" cy="184" rx="10" ry="4" fill="#FFFFFF" opacity="0.85"/>
  <ellipse cx="204" cy="179" rx="11" ry="4.5" fill="#FFFFFF" opacity="0.85"/>

  <!-- Upper Spout Column & NU Golden Lotus Finial -->
  <path d="M 149 112 Q 152 92 151 74 L 169 74 Q 168 92 171 112 A 11 4 0 0 1 149 112 Z" fill="url(#stoneWall)" stroke="{INK}" stroke-width="2.2"/>
  <ellipse cx="160" cy="74" rx="17" ry="6.5" fill="url(#nuGold)" stroke="{INK}" stroke-width="2"/>
  <path d="M 152 72 Q 152 54 160 44 Q 168 54 168 72 Z" fill="url(#nuGold)" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M 157 65 Q 158 55 160 50 Q 162 55 163 65 Z" fill="#FFF7D0" opacity="0.75"/>

  <!-- Graceful Parabolic Water Arcs from Top Finial -->
  <g fill="none" stroke-linecap="round">
    <!-- High center plume -->
    <path d="M 160 44 Q 140 16 122 106" stroke="#8CEBFF" stroke-width="5.2" opacity="0.82"/>
    <path d="M 160 44 Q 140 16 122 106" stroke="#FFFFFF" stroke-width="2.2" opacity="0.92"/>
    <path d="M 160 44 Q 180 16 198 106" stroke="#8CEBFF" stroke-width="5.2" opacity="0.82"/>
    <path d="M 160 44 Q 180 16 198 106" stroke="#FFFFFF" stroke-width="2.2" opacity="0.92"/>
    <!-- Mid graceful arcs -->
    <path d="M 158 46 Q 112 28 84 166" stroke="#8CEBFF" stroke-width="4.4" opacity="0.74"/>
    <path d="M 158 46 Q 112 28 84 166" stroke="#FFFFFF" stroke-width="1.8" opacity="0.88"/>
    <path d="M 162 46 Q 208 28 236 166" stroke="#8CEBFF" stroke-width="4.4" opacity="0.74"/>
    <path d="M 162 46 Q 208 28 236 166" stroke="#FFFFFF" stroke-width="1.8" opacity="0.88"/>
    <!-- Center vertical jet -->
    <path d="M 160 44 Q 160 22 160 18" stroke="#FFFFFF" stroke-width="4.4" opacity="0.88"/>
  </g>
  <!-- Water splash droplets -->
  <circle cx="151" cy="24" r="3.2" fill="#FFFFFF" opacity="0.9"/>
  <circle cx="169" cy="23" r="3" fill="#B5F5FF" opacity="0.9"/>
  <circle cx="160" cy="16" r="3.6" fill="#FFFFFF" opacity="0.92"/>
  <circle cx="100" cy="84" r="2.8" fill="#FFFFFF" opacity="0.85"/>
  <circle cx="220" cy="84" r="2.8" fill="#FFFFFF" opacity="0.85"/>
  <ellipse cx="84" cy="170" rx="8" ry="3.4" fill="#FFFFFF" opacity="0.82"/>
  <ellipse cx="236" cy="170" rx="8" ry="3.4" fill="#FFFFFF" opacity="0.82"/>

  <!-- LINE PLAY Sparkles -->
  {sparkle(136, 40, 7.5, "#FFFFFF", 0.95)}
  {sparkle(194, 52, 6.0, "#FFFCE8", 0.90)}
  {sparkle(96, 152, 5.5, "#FFFFFF", 0.88)}
  {sparkle(224, 156, 6.2, "#FFFFFF", 0.90)}
  {sparkle(160, 196, 5.5, "#FFFFFF", 0.88)}
</svg>'''


# ---------------------------------------------------------------------------
# 3. PROP: UNO PARTY TABLE (260x210, anchor 0.5, 0.78 -> (130, 164))
# ---------------------------------------------------------------------------
def build_prop_uno_table_svg() -> str:
    def cute_chair(cx: float, cy: float, seat_color: str, seat_shade: str, is_front: bool = False) -> str:
        # Rounded cushioned LINE PLAY stool/chair
        back_rest = ""
        if not is_front:
            back_rest = f'''
            <path d="M {cx-16} {cy-6} Q {cx-18} {cy-26} {cx} {cy-28} Q {cx+18} {cy-26} {cx+16} {cy-6} Z"
                  fill="{seat_color}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M {cx-10} {cy-18} Q {cx} {cy-23} {cx+10} {cy-18}" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/>
            '''
        return f'''
        <g>
          <ellipse cx="{cx}" cy="{cy+22}" rx="20" ry="8" fill="#4A3654" opacity="0.18"/>
          <!-- Chair wooden legs -->
          <line x1="{cx-11}" y1="{cy+2}" x2="{cx-14}" y2="{cy+20}" stroke="#B87A4B" stroke-width="4.5" stroke-linecap="round"/>
          <line x1="{cx-11}" y1="{cy+2}" x2="{cx-14}" y2="{cy+20}" stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>
          <line x1="{cx+11}" y1="{cy+2}" x2="{cx+14}" y2="{cy+20}" stroke="#B87A4B" stroke-width="4.5" stroke-linecap="round"/>
          <line x1="{cx+11}" y1="{cy+2}" x2="{cx+14}" y2="{cy+20}" stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>
          {back_rest}
          <!-- Cushion thickness -->
          <ellipse cx="{cx}" cy="{cy+3}" rx="19" ry="10" fill="{seat_shade}" stroke="{INK}" stroke-width="2.2"/>
          <!-- Cushion top -->
          <ellipse cx="{cx}" cy="{cy-1}" rx="18" ry="9.2" fill="{seat_color}" stroke="{INK}" stroke-width="2"/>
          <ellipse cx="{cx-4}" cy="{cy-3.5}" rx="8" ry="3.2" fill="#FFFFFF" opacity="0.42"/>
        </g>'''

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="260" height="210" viewBox="0 0 260 210">
  <defs>
    <radialGradient id="uShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4A3654" stop-opacity="0.32"/>
      <stop offset="68%" stop-color="#5E4969" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#5E4969" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="woodTop" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#F6CE95"/>
      <stop offset="55%" stop-color="#E5AE6D"/>
      <stop offset="100%" stop-color="#CC8E4F"/>
    </linearGradient>
    <linearGradient id="woodEdge" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#D29456"/>
      <stop offset="50%" stop-color="#BA7A42"/>
      <stop offset="100%" stop-color="#9E6332"/>
    </linearGradient>
    <linearGradient id="unoBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF6B6B"/>
      <stop offset="100%" stop-color="#E53935"/>
    </linearGradient>
  </defs>

  <!-- Ground shadow centered at anchor (130, 164) -->
  <ellipse cx="130" cy="172" rx="112" ry="36" fill="url(#uShadow)"/>

  <g transform="translate(0, 10)">
  <!-- Back Chairs (Red & Blue UNO accents) -->
  {cute_chair(66, 94, "#FF8A80", "#E0635A", is_front=False)}
  {cute_chair(194, 94, "#7CC6FE", "#54A1DF", is_front=False)}

  <!-- Table Wooden Legs & Crossbar -->
  <g stroke="{INK}" stroke-width="2.2" stroke-linejoin="round">
    <path d="M 84 124 L 76 164 L 86 164 L 94 124 Z" fill="#C4854C"/>
    <path d="M 176 124 L 184 164 L 174 164 L 166 124 Z" fill="#B5753F"/>
    <rect x="84" y="146" width="92" height="7" rx="3.5" fill="#B87A44"/>
    <path d="M 100 128 L 94 172 L 104 172 L 110 128 Z" fill="#D5965C"/>
    <path d="M 160 128 L 166 172 L 156 172 L 150 128 Z" fill="#C4854C"/>
  </g>

  <!-- Tabletop Beveled Edge -->
  <ellipse cx="130" cy="116" rx="80" ry="39" fill="url(#woodEdge)" stroke="{INK}" stroke-width="2.6"/>
  <!-- Tabletop Top Face -->
  <ellipse cx="130" cy="108" rx="80" ry="37" fill="url(#woodTop)" stroke="{INK}" stroke-width="2.6"/>
  <!-- Soft wood shine -->
  <path d="M 74 92 Q 130 73 186 92" fill="none" stroke="#FFF4DC" stroke-width="3" stroke-linecap="round" opacity="0.52"/>

  <!-- Cream Stitched Game Mat -->
  <ellipse cx="130" cy="108" rx="61" ry="27" fill="#FFF9EE" stroke="#E5C8A0" stroke-width="2"/>
  <ellipse cx="130" cy="108" rx="56" ry="23.5" fill="none" stroke="#F5A75E" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.65"/>

  <!-- Mini Wooden UNO Tabletop Sign Standee (at back edge of table) -->
  <g transform="translate(130, 72)">
    <rect x="-25" y="-14" width="50" height="22" rx="8" fill="url(#unoBadgeGrad)" stroke="{INK}" stroke-width="2"/>
    <ellipse cx="0" cy="-3" rx="19" ry="8" fill="#FFD54F" transform="rotate(-10 0 -3)"/>
    <text x="0" y="1" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="900" fill="#D32F2F" stroke="#FFFDF5" stroke-width="0.6">UNO</text>
    <rect x="-4" y="8" width="8" height="6" rx="2" fill="#C4854C" stroke="{INK}" stroke-width="1.6"/>
  </g>

  <!-- UNO Draw Deck (Dark Navy with Red Oval) -->
  <g transform="translate(105, 102) rotate(-14)">
    <rect x="-12" y="-5" width="24" height="17" rx="3.5" fill="#1F263B" stroke="{INK}" stroke-width="1.8"/>
    <rect x="-12" y="-9" width="24" height="17" rx="3.5" fill="#2A3452" stroke="{INK}" stroke-width="1.8"/>
    <ellipse cx="0" cy="-0.5" rx="9" ry="5.5" fill="#EF4444" transform="rotate(-18 0 -0.5)"/>
    <ellipse cx="-1" cy="-1.5" rx="4" ry="2" fill="#FDE047" transform="rotate(-18 -1 -1.5)"/>
  </g>

  <!-- Fanned Colorful Played UNO Cards -->
  <g stroke="{INK}" stroke-width="1.5">
    <!-- Blue card -->
    <g transform="translate(134, 98) rotate(12)">
      <rect x="-10" y="-7" width="20" height="14" rx="3" fill="#FFFFFF"/>
      <rect x="-8" y="-5" width="16" height="10" rx="2" fill="#3B82F6" stroke="none"/>
      <ellipse cx="0" cy="0" rx="5.5" ry="3.2" fill="#FFFFFF" stroke="none" opacity="0.88"/>
    </g>
    <!-- Green card -->
    <g transform="translate(148, 106) rotate(28)">
      <rect x="-10" y="-7" width="20" height="14" rx="3" fill="#FFFFFF"/>
      <rect x="-8" y="-5" width="16" height="10" rx="2" fill="#22C55E" stroke="none"/>
      <ellipse cx="0" cy="0" rx="5.5" ry="3.2" fill="#FFFFFF" stroke="none" opacity="0.88"/>
    </g>
    <!-- Yellow card -->
    <g transform="translate(126, 114) rotate(-8)">
      <rect x="-10" y="-7" width="20" height="14" rx="3" fill="#FFFFFF"/>
      <rect x="-8" y="-5" width="16" height="10" rx="2" fill="#FACC15" stroke="none"/>
      <ellipse cx="0" cy="0" rx="5.5" ry="3.2" fill="#FFFFFF" stroke="none" opacity="0.88"/>
    </g>
    <!-- Red +2 highlight card on top -->
    <g transform="translate(139, 112) rotate(5)">
      <rect x="-10" y="-7.5" width="20" height="15" rx="3" fill="#FFFFFF"/>
      <rect x="-8" y="-5.5" width="16" height="11" rx="2" fill="#EF4444" stroke="none"/>
      <ellipse cx="0" cy="0" rx="6" ry="3.5" fill="#FFFFFF" stroke="none" opacity="0.92"/>
      <text x="0" y="2.6" text-anchor="middle" font-family="sans-serif" font-size="7.5" font-weight="900" fill="#DC2626" stroke="none">+2</text>
    </g>
  </g>

  <!-- Two Cute Pastel Iced Drink Cups on the Table -->
  <g transform="translate(82, 112)">
    <path d="M -5 -4 L -4 6 A 4 2 0 0 0 4 6 L 5 -4 Z" fill="#FFB878" stroke="{INK}" stroke-width="1.5"/>
    <ellipse cx="0" cy="-4" rx="5.5" ry="2.4" fill="#FFFDF8" stroke="{INK}" stroke-width="1.4"/>
    <line x1="1" y1="-4" x2="3.5" y2="-11" stroke="#FF6B8B" stroke-width="1.8" stroke-linecap="round"/>
  </g>
  <g transform="translate(178, 108)">
    <path d="M -5 -4 L -4 6 A 4 2 0 0 0 4 6 L 5 -4 Z" fill="#A5E6A1" stroke="{INK}" stroke-width="1.5"/>
    <ellipse cx="0" cy="-4" rx="5.5" ry="2.4" fill="#FFFDF8" stroke="{INK}" stroke-width="1.4"/>
    <line x1="-1" y1="-4" x2="-3.5" y2="-11" stroke="#F58220" stroke-width="1.8" stroke-linecap="round"/>
  </g>

  <!-- Front Chairs (Sunny Yellow & Mint Green UNO accents) -->
  {cute_chair(66, 152, "#FFE074", "#E2B942", is_front=True)}
  {cute_chair(194, 152, "#8CE0A0", "#61B878", is_front=True)}

  <!-- Sparkle -->
  {sparkle(166, 60, 5.5, "#FFFDF5", 0.9)}
  </g>
</svg>'''


# ---------------------------------------------------------------------------
# 4. PROP: STUDY GAZEBO (300x260, anchor 0.5, 0.80 -> (150, 208))
# ---------------------------------------------------------------------------
def build_prop_study_gazebo_svg() -> str:
    # Fairy light bulbs slung gently along front roof eave
    bulbs = []
    for i, bx in enumerate(range(62, 240, 22)):
        # Parabolic sag
        t = (bx - 150) / 90.0
        by = 114 - 8 * (t * t)
        color = "#FFF4A3" if i % 2 == 0 else "#FFD39E"
        bulbs.append(f'<circle cx="{bx}" cy="{by:.1f}" r="5.5" fill="{color}" opacity="0.32"/>')
        bulbs.append(f'<circle cx="{bx}" cy="{by:.1f}" r="2.8" fill="{color}" stroke="{INK_SOFT}" stroke-width="1"/>')
    fairy_lights = "\n".join(bulbs)

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="300" height="260" viewBox="0 0 300 260">
  <defs>
    <radialGradient id="gShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4A3654" stop-opacity="0.34"/>
      <stop offset="68%" stop-color="#5E4969" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#5E4969" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gRoofLeft" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#FFC76A"/>
      <stop offset="50%" stop-color="#F68422"/>
      <stop offset="100%" stop-color="#D76012"/>
    </linearGradient>
    <linearGradient id="gRoofRight" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EA751D"/>
      <stop offset="100%" stop-color="#BD4B0E"/>
    </linearGradient>
    <linearGradient id="gDeck" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF5E4"/>
      <stop offset="100%" stop-color="#E7CEAE"/>
    </linearGradient>
    <linearGradient id="gPillar" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="55%" stop-color="#F6E5CE"/>
      <stop offset="100%" stop-color="#DEC4A4"/>
    </linearGradient>
    <linearGradient id="gGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF5B8"/>
      <stop offset="55%" stop-color="#F8BA3A"/>
      <stop offset="100%" stop-color="#C97B14"/>
    </linearGradient>
  </defs>

  <!-- Ground shadow centered at anchor (150, 208) -->
  <ellipse cx="150" cy="214" rx="122" ry="42" fill="url(#gShadow)"/>

  <!-- Raised Pavilion Deck Base -->
  <path d="M 46 196 L 46 210 Q 150 250 254 210 L 254 196 Z" fill="#D4B798" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="150" cy="196" rx="105" ry="38" fill="url(#gDeck)" stroke="{INK}" stroke-width="2.5"/>
  <!-- Subtle front entry step -->
  <path d="M 118 228 L 182 228 L 186 239 Q 150 245 114 239 Z" fill="#F5DFC2" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

  <!-- Back Pillars & Cozy Wooden Railings -->
  <rect x="82" y="100" width="12" height="84" rx="3" fill="#DEC4A4" stroke="{INK}" stroke-width="2"/>
  <rect x="206" y="100" width="12" height="84" rx="3" fill="#DEC4A4" stroke="{INK}" stroke-width="2"/>
  <!-- Back bench / railing -->
  <rect x="88" y="152" width="124" height="10" rx="4" fill="#E6BE8A" stroke="{INK}" stroke-width="2"/>
  <rect x="88" y="164" width="124" height="7" rx="3" fill="#D5A46B" stroke="{INK}" stroke-width="1.8"/>

  <!-- Side Benches -->
  <path d="M 68 176 L 96 172 L 96 198 L 68 202 Z" fill="#E6B87E" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M 204 172 L 232 176 L 232 202 L 204 198 Z" fill="#D8A66D" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>

  <!-- Central Wooden Study Table -->
  <g>
    <!-- Table legs -->
    <rect x="114" y="176" width="8" height="28" rx="2.5" fill="#B87A44" stroke="{INK}" stroke-width="1.8"/>
    <rect x="178" y="176" width="8" height="28" rx="2.5" fill="#A66B38" stroke="{INK}" stroke-width="1.8"/>
    <!-- Table slab -->
    <rect x="102" y="162" width="96" height="22" rx="8" fill="#EAB779" stroke="{INK}" stroke-width="2.2"/>
    <rect x="105" y="164" width="90" height="8" rx="4" fill="#F7D3A0"/>

    <!-- Silver-Mint Laptop -->
    <g transform="translate(128, 158)">
      <path d="M -14 4 L -10 -12 L 14 -12 L 12 4 Z" fill="#D7ECE8" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M -11 2 L -8 -9 L 11 -9 L 9 2 Z" fill="#8CD6F2"/>
      <line x1="-5" y1="-5" x2="6" y2="-5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="-6" y1="-1" x2="3" y2="-1" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="-16" y="4" width="32" height="5" rx="2.5" fill="#B9D7D2" stroke="{INK}" stroke-width="1.6"/>
    </g>

    <!-- Stacked Colorful Textbooks -->
    <g transform="translate(170, 162)">
      <rect x="-14" y="-2" width="28" height="7" rx="2" fill="#F58220" stroke="{INK}" stroke-width="1.5"/>
      <rect x="-12" y="-8" width="25" height="6.5" rx="2" fill="#6EC1F0" stroke="{INK}" stroke-width="1.5"/>
      <rect x="-10" y="-14" width="22" height="6" rx="2" fill="#FFF7D6" stroke="{INK}" stroke-width="1.5"/>
    </g>

    <!-- Open Notebook & Cute Mug -->
    <path d="M 142 169 L 156 168 L 160 178 L 145 179 Z" fill="#FFFFFF" stroke="{INK}" stroke-width="1.4"/>
    <circle cx="112" cy="171" r="4.5" fill="#FF9EB5" stroke="{INK}" stroke-width="1.4"/>
  </g>

  <!-- Front Cream Pillars with Thai-Modern Capital Accents -->
  <g>
    <rect x="64" y="102" width="15" height="106" rx="4" fill="url(#gPillar)" stroke="{INK}" stroke-width="2.4"/>
    <rect x="60" y="200" width="23" height="10" rx="3" fill="#FFF7EB" stroke="{INK}" stroke-width="2"/>
    <rect x="221" y="102" width="15" height="106" rx="4" fill="url(#gPillar)" stroke="{INK}" stroke-width="2.4"/>
    <rect x="217" y="200" width="23" height="10" rx="3" fill="#FFF7EB" stroke="{INK}" stroke-width="2"/>
    <!-- Decorative corner brackets -->
    <path d="M 79 112 Q 94 112 96 102 L 79 102 Z" fill="#F58220" stroke="{INK}" stroke-width="1.8"/>
    <path d="M 221 112 Q 206 112 204 102 L 221 102 Z" fill="#F58220" stroke="{INK}" stroke-width="1.8"/>
  </g>

  <!-- Warm Fairy Lights String under Eaves -->
  <path d="M 60 106 Q 150 124 240 106" fill="none" stroke="{INK_SOFT}" stroke-width="1.6"/>
  {fairy_lights}

  <!-- Signature NU Orange-Gold Tiered Pavilion Roof -->
  <!-- Cream scalloped eave beam -->
  <rect x="44" y="96" width="212" height="12" rx="6" fill="#FFF7EA" stroke="{INK}" stroke-width="2.4"/>
  <!-- Lower hip roof -->
  <path d="M 32 100 L 76 54 L 224 54 L 268 100 Z" fill="url(#gRoofLeft)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
  <!-- Shaded right roof facet -->
  <path d="M 188 54 L 224 54 L 268 100 L 210 100 Z" fill="url(#gRoofRight)" opacity="0.55"/>
  <!-- Subtle roof tile lines -->
  <line x1="56" y1="74" x2="244" y2="74" stroke="#B84B0E" stroke-width="1.6" opacity="0.34"/>
  <line x1="44" y1="87" x2="256" y2="87" stroke="#B84B0E" stroke-width="1.6" opacity="0.34"/>
  <!-- Sunlit highlight on left roof slope -->
  <path d="M 52 94 L 84 60 L 116 60 L 92 94 Z" fill="#FFE6A8" opacity="0.32"/>

  <!-- Upper Second-Tier Roof Cap -->
  <path d="M 78 58 L 150 24 L 222 58 Z" fill="url(#gRoofLeft)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M 94 56 L 150 32 L 206 56 Z" fill="#FFF7E7" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
  <!-- Cute hanging STUDY emblem in pediment -->
  <rect x="122" y="42" width="56" height="16" rx="8" fill="#F58220" stroke="{INK}" stroke-width="1.8"/>
  <text x="150" y="53.5" text-anchor="middle" font-family="sans-serif" font-size="9.5" font-weight="800" letter-spacing="0.8" fill="#FFFDF5">STUDY</text>

  <!-- Golden Roof Finial Spire -->
  <path d="M 144 26 L 150 8 L 156 26 Z" fill="url(#gGold)" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="150" cy="24" r="4.5" fill="#FFF5C4" stroke="{INK}" stroke-width="1.6"/>

  <!-- Sparkle -->
  {sparkle(178, 22, 6, "#FFFDF5", 0.92)}
</svg>'''


# ---------------------------------------------------------------------------
# 5. PROP: THA PHO CAFE BOOTH (280x250, anchor 0.5, 0.82 -> (140, 205))
# ---------------------------------------------------------------------------
def build_prop_cafe_booth_svg() -> str:
    # Scalloped pastel coral-orange & cream striped awning (7 scallops)
    stripes = []
    scallop_w = 28
    start_x = 42
    for i in range(7):
        sx = start_x + i * scallop_w
        fill = "#FF8B5E" if i % 2 == 0 else "#FFF9EE"
        shade = "#E86C3F" if i % 2 == 0 else "#F2DFC6"
        top_x1 = 56 + i * 24
        top_x2 = top_x1 + 24
        stripes.append(f'''
        <path d="M {top_x1} 54 L {top_x2} 54 L {sx + scallop_w} 92 L {sx} 92 Z" fill="{fill}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M {sx} 92 A {scallop_w/2} 11 0 0 0 {sx + scallop_w} 92 Z" fill="{shade}" stroke="{INK}" stroke-width="2"/>
        ''')
    awning_svg = "\n".join(stripes)

    # Mini QR code pattern for coupon standee
    qr_cells = [
        (0,0),(1,0),(2,0),(0,1),(2,1),(0,2),(1,2),(2,2),
        (4,0),(5,0),(6,0),(4,1),(6,1),(4,2),(5,2),(6,2),
        (0,4),(1,4),(2,4),(0,5),(2,5),(0,6),(1,6),(2,6),
        (4,4),(6,4),(5,5),(4,6),(6,6),
    ]
    qr_rects = "\n".join(
        f'<rect x="{182 + cx*2.6:.1f}" y="{115 + cy*2.6:.1f}" width="2.2" height="2.2" fill="{INK}"/>'
        for cx, cy in qr_cells
    )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="280" height="250" viewBox="0 0 280 250">
  <defs>
    <radialGradient id="cShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4A3654" stop-opacity="0.34"/>
      <stop offset="68%" stop-color="#5E4969" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#5E4969" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="boothBody" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF7"/>
      <stop offset="62%" stop-color="#F9E9D4"/>
      <stop offset="100%" stop-color="#E7CEB0"/>
    </linearGradient>
    <linearGradient id="counterWood" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F6CC94"/>
      <stop offset="100%" stop-color="#D49254"/>
    </linearGradient>
    <linearGradient id="signGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFB954"/>
      <stop offset="100%" stop-color="#F2761D"/>
    </linearGradient>
  </defs>

  <!-- Ground shadow centered at anchor (140, 205) -->
  <ellipse cx="140" cy="211" rx="112" ry="38" fill="url(#cShadow)"/>

  <!-- Back Kiosk Posts -->
  <rect x="64" y="88" width="12" height="62" rx="3" fill="#FFF7EA" stroke="{INK}" stroke-width="2.2"/>
  <rect x="204" y="88" width="12" height="62" rx="3" fill="#FFF7EA" stroke="{INK}" stroke-width="2.2"/>

  <!-- Cute Mini Bunting Flags under Awning -->
  <path d="M 74 104 Q 140 116 206 104" fill="none" stroke="{INK_SOFT}" stroke-width="1.4"/>
  <polygon points="88,107 98,108 93,118" fill="#FFB347" stroke="{INK}" stroke-width="1.2"/>
  <polygon points="112,110 122,111 117,121" fill="#8CD6B4" stroke="{INK}" stroke-width="1.2"/>
  <polygon points="135,111 145,111 140,121" fill="#FF97B3" stroke="{INK}" stroke-width="1.2"/>
  <polygon points="158,111 168,110 163,121" fill="#FFE074" stroke="{INK}" stroke-width="1.2"/>
  <polygon points="182,108 192,107 187,118" fill="#7CC6FE" stroke="{INK}" stroke-width="1.2"/>

  <!-- Countertop Items (back to front) -->
  <!-- Pastel Mint Espresso Machine (left) -->
  <g transform="translate(88, 126)">
    <rect x="-14" y="-12" width="28" height="24" rx="5" fill="#9EE2C8" stroke="{INK}" stroke-width="2"/>
    <rect x="-10" y="-8" width="20" height="8" rx="2.5" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.3"/>
    <circle cx="-4" cy="-4" r="2.2" fill="#F58220"/>
    <circle cx="4" cy="-4" r="2.2" fill="#52342C"/>
    <rect x="-6" y="4" width="12" height="6" rx="1.5" fill="#5E463C"/>
  </g>

  <!-- Glass Pastry Dome with Croissants & Cupcake (center-left) -->
  <g transform="translate(132, 132)">
    <ellipse cx="0" cy="4" rx="17" ry="6" fill="#E9C79B" stroke="{INK}" stroke-width="1.8"/>
    <!-- Croissant + cupcake inside -->
    <ellipse cx="-5" cy="1" rx="6" ry="3.8" fill="#F0A554" stroke="{INK}" stroke-width="1.3"/>
    <path d="M 2 3 L 4 -2 L 10 -2 L 12 3 Z" fill="#FF97B3" stroke="{INK}" stroke-width="1.2"/>
    <circle cx="7" cy="-3.5" r="3.8" fill="#FFF5E6" stroke="{INK}" stroke-width="1.2"/>
    <circle cx="7" cy="-6.8" r="1.5" fill="#EF4444"/>
    <!-- Glass dome -->
    <path d="M -15 3 A 15 16 0 0 1 15 3 Z" fill="#DFF7FF" fill-opacity="0.46" stroke="{INK_SOFT}" stroke-width="1.6"/>
    <path d="M -9 -6 Q -5 -11 0 -10" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
    <circle cx="0" cy="-14" r="2.5" fill="#FFFDF8" stroke="{INK_SOFT}" stroke-width="1.4"/>
  </g>

  <!-- Two Iced Drinks (Thai Tea & Matcha) -->
  <g transform="translate(160, 130)">
    <path d="M -5 -4 L -4 8 L 4 8 L 5 -4 Z" fill="#F69B46" stroke="{INK}" stroke-width="1.5"/>
    <path d="M -5 -4 A 5 4.5 0 0 1 5 -4 Z" fill="#FFFDF8" stroke="{INK}" stroke-width="1.4"/>
    <line x1="1" y1="-8" x2="3" y2="-15" stroke="#FF6B8B" stroke-width="1.8" stroke-linecap="round"/>
  </g>

  <!-- Prominent QR Coupon Tabletop Standee (right) -->
  <g>
    <rect x="177" y="106" width="28" height="33" rx="4.5" fill="#FFFFFF" stroke="{INK}" stroke-width="2"/>
    <rect x="178" y="107" width="26" height="6.5" rx="2" fill="#F58220"/>
    {qr_rects}
    <rect x="175" y="137" width="32" height="5" rx="2" fill="#D5965C" stroke="{INK}" stroke-width="1.6"/>
  </g>

  <!-- Main Kiosk Counter Base (x: 62..218, y: 142..214) -->
  <rect x="64" y="146" width="152" height="66" rx="8" fill="url(#boothBody)" stroke="{INK}" stroke-width="2.6"/>
  <!-- Vertical pastel wood beadboard paneling -->
  <g stroke="#DEC3A4" stroke-width="1.8" opacity="0.8">
    <line x1="84" y1="154" x2="84" y2="202"/>
    <line x1="104" y1="154" x2="104" y2="202"/>
    <line x1="124" y1="154" x2="124" y2="202"/>
    <line x1="144" y1="154" x2="144" y2="202"/>
    <line x1="164" y1="154" x2="164" y2="202"/>
    <line x1="184" y1="154" x2="184" y2="202"/>
    <line x1="204" y1="154" x2="204" y2="202"/>
  </g>
  <!-- Bottom cream baseboard -->
  <rect x="62" y="202" width="156" height="12" rx="4" fill="#E5C8A8" stroke="{INK}" stroke-width="2.2"/>
  <!-- Decorative center cafe emblem on counter front -->
  <rect x="108" y="164" width="64" height="30" rx="10" fill="#FFFDF8" stroke="#E8B88A" stroke-width="2"/>
  <text x="140" y="177" text-anchor="middle" font-family="sans-serif" font-size="9.5" font-weight="800" fill="#D45F12">COUPON</text>
  <text x="140" y="188.5" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="700" fill="#7D5548">QR -20%</text>

  <!-- Warm Honey-Wood Countertop Slab -->
  <rect x="56" y="138" width="168" height="14" rx="6" fill="url(#counterWood)" stroke="{INK}" stroke-width="2.6"/>
  <rect x="60" y="140" width="160" height="4.5" rx="2.2" fill="#FFE6BD" opacity="0.65"/>

  <!-- Cute A-Frame Chalkboard Menu Stand (front-left) -->
  <g transform="translate(52, 192)">
    <path d="M -18 22 L -13 -14 L 17 -14 L 20 22 Z" fill="#D5965C" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M -14 16 L -10 -10 L 13 -10 L 15 16 Z" fill="#3D4C4A" stroke="{INK}" stroke-width="1.4"/>
    <!-- Cute coffee cup & % doodle -->
    <rect x="-4" y="-5" width="10" height="8" rx="2" fill="#FFFDF8"/>
    <path d="M 6 -3 Q 9 -3 9 0 Q 9 2 6 2" fill="none" stroke="#FFFDF8" stroke-width="1.4"/>
    <text x="1.5" y="12.5" text-anchor="middle" font-family="sans-serif" font-size="6.8" font-weight="800" fill="#FFD56B">PROMO</text>
  </g>

  <!-- Scalloped Coral-Orange & Cream Striped Awning -->
  <g>
    <!-- Soft shadow under awning -->
    <rect x="48" y="92" width="184" height="10" rx="5" fill="#4A3654" opacity="0.14"/>
    {awning_svg}
  </g>

  <!-- Rounded Top Signboard: THA PHO CAFE -->
  <g>
    <rect x="74" y="16" width="132" height="40" rx="14" fill="url(#signGold)" stroke="{INK}" stroke-width="2.6"/>
    <rect x="80" y="21" width="120" height="30" rx="10" fill="#FFFBF2" stroke="#F59B42" stroke-width="1.8"/>
    <!-- Steaming coffee cup icon -->
    <g transform="translate(97, 37)">
      <path d="M -6 -4 L -5 5 A 5 3 0 0 0 5 5 L 6 -4 Z" fill="#F58220" stroke="{INK}" stroke-width="1.5"/>
      <path d="M 6 -2 Q 9 -2 9 1 Q 9 3 6 3" fill="none" stroke="{INK}" stroke-width="1.5"/>
      <path d="M -2 -7 Q -3 -10 -1 -11 M 2 -7 Q 1 -10 3 -11" fill="none" stroke="#E08B4B" stroke-width="1.3" stroke-linecap="round"/>
    </g>
    <text x="150" y="34.5" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="900" letter-spacing="0.6" fill="#52342C">THA PHO</text>
    <text x="150" y="45.5" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="800" letter-spacing="1.4" fill="#E06716">CAFE</text>
  </g>

  <!-- Cute Dangling Pastel Coupon Ticket Tag on Right Awning Corner -->
  <g transform="translate(226, 78) rotate(12)">
    <rect x="-15" y="-10" width="30" height="20" rx="5" fill="#FFE074" stroke="{INK}" stroke-width="2"/>
    <circle cx="-15" cy="0" r="3" fill="#FFFDF5"/>
    <circle cx="15" cy="0" r="3" fill="#FFFDF5"/>
    <text x="0" y="3.5" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="900" fill="#C44D0E">QR</text>
  </g>

  <!-- Sparkles -->
  {sparkle(212, 102, 6, "#FFF9C4", 0.95)}
  {sparkle(66, 26, 5.5, "#FFFDF5", 0.9)}
</svg>'''


# ---------------------------------------------------------------------------
# 6. PROP: FLUFFY PASTEL CAMPUS TREE (200x240, anchor 0.5, 0.85 -> (100, 204))
# ---------------------------------------------------------------------------
def build_prop_tree_svg() -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240" viewBox="0 0 200 240">
  <defs>
    <radialGradient id="tShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#3E5C45" stop-opacity="0.34"/>
      <stop offset="68%" stop-color="#4A6852" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#4A6852" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="trunkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#BA825B"/>
      <stop offset="38%" stop-color="#9B6443"/>
      <stop offset="100%" stop-color="#764830"/>
    </linearGradient>
    <radialGradient id="leafMain" cx="38%" cy="30%" r="68%">
      <stop offset="0%" stop-color="#C9F29B"/>
      <stop offset="48%" stop-color="#87CF70"/>
      <stop offset="100%" stop-color="#58A457"/>
    </radialGradient>
    <radialGradient id="leafDeep" cx="50%" cy="45%" r="58%">
      <stop offset="0%" stop-color="#78C268"/>
      <stop offset="100%" stop-color="#4C8F51"/>
    </radialGradient>
  </defs>

  <!-- Ground shadow centered at anchor (100, 204) -->
  <ellipse cx="100" cy="208" rx="64" ry="23" fill="url(#tShadow)"/>

  <!-- Warm Caramel-Cocoa Trunk with Root Flares -->
  <path d="M 88 128 Q 90 168 78 202 Q 86 210 100 209 Q 114 210 122 202 Q 110 168 112 128 Z"
        fill="url(#trunkGrad)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <!-- Trunk highlight & cute bark knot -->
  <path d="M 93 136 Q 94 168 86 198" fill="none" stroke="#D8A379" stroke-width="3.4" stroke-linecap="round" opacity="0.62"/>
  <ellipse cx="104" cy="172" rx="3.2" ry="5" fill="#633A26" opacity="0.55"/>

  <!-- Cute Grass Tufts & Daisies around Roots -->
  <path d="M 74 205 Q 70 194 64 192 M 76 205 Q 76 194 79 191 M 124 205 Q 128 195 134 193 M 122 205 Q 122 195 119 192"
        fill="none" stroke="{INK_GREEN}" stroke-width="2.4" stroke-linecap="round"/>
  {flower_cluster(82, 205, "#FFFDF5", "#FFE066", 0.78)}
  {flower_cluster(120, 204, "#FFB3C6", "#FFE066", 0.72)}

  <!-- Fluffy Unified Scalloped LINE PLAY Canopy (no harsh inner circle seams) -->
  <!-- Unified silhouette path with lush cloud lobes -->
  <path d="M 48 144
           C 22 140, 14 114, 24 94
           C 16 74, 30 50, 54 48
           C 62 24, 86 14, 106 18
           C 128 16, 148 30, 154 50
           C 178 54, 186 78, 176 98
           C 184 118, 172 142, 146 144
           C 132 156, 114 158, 100 152
           C 86 158, 66 156, 48 144 Z"
        fill="url(#leafMain)" stroke="{INK_GREEN}" stroke-width="2.8" stroke-linejoin="round"/>

  <!-- Soft cel-shaded deeper green lower canopy volume -->
  <path d="M 30 112
           Q 44 134 68 128
           Q 86 140 104 132
           Q 124 140 142 128
           Q 164 134 172 110
           C 178 126, 168 142, 146 143
           C 132 154, 114 156, 100 150
           C 86 156, 66 154, 48 143
           C 28 140, 22 124, 30 112 Z"
        fill="url(#leafDeep)" opacity="0.62"/>

  <!-- Sunlit Lime-Cream Top-Left Highlights -->
  <ellipse cx="82" cy="44" rx="26" ry="15" fill="#E4FBAC" opacity="0.66" transform="rotate(-14 82 44)"/>
  <ellipse cx="48" cy="80" rx="18" ry="11" fill="#E0FAAB" opacity="0.54" transform="rotate(-22 48 80)"/>
  <ellipse cx="122" cy="52" rx="16" ry="9" fill="#E4FBAC" opacity="0.50" transform="rotate(14 122 52)"/>

  <!-- Hand-crafted scalloped interior leaf-cluster accents -->
  <path d="M 46 116 Q 62 126 78 118 M 86 122 Q 102 132 118 122 M 126 116 Q 142 124 156 114"
        fill="none" stroke="#45884B" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
  <path d="M 62 82 Q 78 90 92 82 M 112 80 Q 128 88 142 80"
        fill="none" stroke="#5AA758" stroke-width="2.2" stroke-linecap="round" opacity="0.52"/>

  <!-- Cute NU Orange-Peach Campus Blossoms on Canopy -->
  {flower_cluster(64, 72, "#FFB86B", "#FFF5B8", 0.92)}
  {flower_cluster(132, 68, "#FFA8B8", "#FFF5B8", 0.88)}
  {flower_cluster(102, 46, "#FFD479", "#FFFDF5", 0.84)}
  {flower_cluster(84, 108, "#FFB86B", "#FFF5B8", 0.86)}
  {flower_cluster(138, 104, "#FFFDF2", "#FFD56B", 0.84)}

  <!-- Subtle Sparkles -->
  {sparkle(56, 36, 5.5, "#FFFDF5", 0.88)}
  {sparkle(154, 48, 5.0, "#FFFDF5", 0.85)}
</svg>'''


def render_svg_to_png(svg_path: Path, png_path: Path, width: int, height: int) -> None:
    """Render SVG via rsvg-convert (verified clean premultiplied alpha, zero halo) and optimize PNG."""
    cmd = [
        "rsvg-convert",
        "-w", str(width),
        "-h", str(height),
        "-o", str(png_path),
        str(svg_path),
    ]
    subprocess.run(cmd, check=True)
    # Re-save with PIL optimize=True to keep file sizes lean for web/mobile
    with Image.open(png_path) as im:
        im = im.convert("RGBA")
        im.save(png_path, format="PNG", optimize=True)


def make_composite_preview() -> None:
    """Compose map_bg.png + all 6 props (y-sorted) + Chibi avatar at spawn (800, 640)."""
    bg = Image.open(OUT_DIR / "map_bg.png").convert("RGBA")

    # Collect renderables sorted by world anchor Y (exact same y-sorting rule as Dev's React engine!)
    renderables = []

    for prop in MAP_ZONES["props"]:
        img = Image.open(OUT_DIR / prop["file"]).convert("RGBA")
        ax = prop["width"] * prop["anchor"]["x"]
        ay = prop["height"] * prop["anchor"]["y"]
        px = int(round(prop["x"] - ax))
        py = int(round(prop["y"] - ay))
        renderables.append((prop["y"], prop["id"], img, px, py))

    # Add Chibi avatar at spawn (800, 640) scaled to height = 160px (512x512 -> 160x160)
    if AVATAR_PREVIEW.exists():
        av = Image.open(AVATAR_PREVIEW).convert("RGBA")
        av_size = 160
        av_scaled = av.resize((av_size, av_size), Image.Resampling.LANCZOS)
        # Avatar anchor is (256/512, 448/512) = (0.5, 0.875) -> (80, 140)
        av_ax = av_size * 0.5
        av_ay = av_size * 0.875
        av_x = int(round(MAP_ZONES["spawn"]["x"] - av_ax))
        av_y = int(round(MAP_ZONES["spawn"]["y"] - av_ay))
        renderables.append((MAP_ZONES["spawn"]["y"], "player_avatar", av_scaled, av_x, av_y))

    renderables.sort(key=lambda item: item[0])

    for _y, _name, img, px, py in renderables:
        bg.alpha_composite(img, dest=(px, py))

    out_path = OUT_DIR / "preview_campus_composite.png"
    bg.save(out_path, format="PNG", optimize=True)


def make_props_inspection_sheet() -> None:
    """Create a dark-background QA inspection sheet showing all 5 unique props with anchor crosshairs & collision ellipses."""
    unique_props = [
        MAP_ZONES["props"][0],  # nu_fountain
        MAP_ZONES["props"][1],  # uno_table
        MAP_ZONES["props"][2],  # study_gazebo
        MAP_ZONES["props"][3],  # cafe_booth
        MAP_ZONES["props"][4],  # prop_tree
    ]
    cell_w, cell_h = 360, 320
    cols = 3
    rows = 2
    sheet = Image.new("RGBA", (cell_w * cols, cell_h * rows), (20, 27, 41, 255))
    draw = ImageDraw.Draw(sheet)

    for idx, prop in enumerate(unique_props):
        r, c = divmod(idx, cols)
        ox = c * cell_w + (cell_w - prop["width"]) // 2
        oy = r * cell_h + (cell_h - prop["height"]) // 2 + 10

        # Subtle checkerboard behind prop box
        tile = 16
        for y in range(0, prop["height"], tile):
            for x in range(0, prop["width"], tile):
                col = (28, 37, 56, 255) if ((x // tile + y // tile) % 2 == 0) else (20, 27, 41, 255)
                draw.rectangle([ox + x, oy + y, ox + min(x + tile, prop["width"]), oy + min(y + tile, prop["height"])], fill=col)

        # Draw prop image
        im = Image.open(OUT_DIR / prop["file"]).convert("RGBA")
        sheet.alpha_composite(im, dest=(ox, oy))

        # Bounding frame
        draw.rectangle([ox, oy, ox + prop["width"] - 1, oy + prop["height"] - 1], outline=(100, 140, 190, 180), width=1)

        # Collision ellipse & anchor crosshair
        ax = ox + prop["width"] * prop["anchor"]["x"]
        ay = oy + prop["height"] * prop["anchor"]["y"]
        rx = prop["collision"]["rx"]
        ry = prop["collision"]["ry"]
        draw.ellipse([ax - rx, ay - ry, ax + rx, ay + ry], outline=(255, 196, 60, 220), width=2)
        draw.line([ax - 12, ay, ax + 12, ay], fill=(255, 70, 100, 255), width=2)
        draw.line([ax, ay - 12, ax, ay + 12], fill=(255, 70, 100, 255), width=2)
        draw.text((c * cell_w + 14, r * cell_h + 10), f'{prop["file"]} ({prop["width"]}x{prop["height"]})', fill=(235, 242, 255, 255))

    sheet.save(SRC_DIR / "inspection_props.png", format="PNG", optimize=True)


def verify_outputs() -> dict:
    """Verify exact sizes, RGBA alpha, corners, bounding boxes, and file sizes."""
    report = {"files": [], "total_bytes": 0, "all_ok": True}
    expected = [
        ("map_bg.png", 1600, 1000, False),
        ("prop_fountain.png", 320, 260, True),
        ("prop_uno_table.png", 260, 210, True),
        ("prop_study_gazebo.png", 300, 260, True),
        ("prop_cafe_booth.png", 280, 250, True),
        ("prop_tree.png", 200, 240, True),
    ]
    for fname, ew, eh, expect_transparent in expected:
        p = OUT_DIR / fname
        size_b = p.stat().st_size
        report["total_bytes"] += size_b
        with Image.open(p) as im:
            w, h = im.size
            mode = im.mode
            rgba = im.convert("RGBA")
            px = rgba.load()
            corners_alpha = [
                px[0, 0][3],
                px[w - 1, 0][3],
                px[0, h - 1][3],
                px[w - 1, h - 1][3],
            ]
            bbox = rgba.getbbox()
            # Check border clipping on transparent props (any pixel at x=0, x=w-1, y=0, y=h-1 with alpha>20)
            clipped_edge_px = 0
            if expect_transparent:
                for x in range(w):
                    if px[x, 0][3] > 20 or px[x, h - 1][3] > 20:
                        clipped_edge_px += 1
                for y in range(h):
                    if px[0, y][3] > 20 or px[w - 1, y][3] > 20:
                        clipped_edge_px += 1

            ok = (w == ew and h == eh and mode == "RGBA")
            if expect_transparent:
                ok = ok and all(a == 0 for a in corners_alpha) and clipped_edge_px == 0
            if not ok:
                report["all_ok"] = False

            report["files"].append({
                "file": fname,
                "size": f"{w}x{h}",
                "mode": mode,
                "kb": round(size_b / 1024, 1),
                "corners_alpha": corners_alpha,
                "bbox": bbox,
                "clipped_edge_px": clipped_edge_px,
                "ok": ok,
            })
    return report


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SRC_DIR.mkdir(parents=True, exist_ok=True)

    assets = [
        ("map_bg", build_map_bg_svg(), 1600, 1000),
        ("prop_fountain", build_prop_fountain_svg(), 320, 260),
        ("prop_uno_table", build_prop_uno_table_svg(), 260, 210),
        ("prop_study_gazebo", build_prop_study_gazebo_svg(), 300, 260),
        ("prop_cafe_booth", build_prop_cafe_booth_svg(), 280, 250),
        ("prop_tree", build_prop_tree_svg(), 200, 240),
    ]

    for stem, svg_text, w, h in assets:
        svg_path = SRC_DIR / f"{stem}.svg"
        png_path = OUT_DIR / f"{stem}.png"
        svg_path.write_text(svg_text, encoding="utf-8")
        render_svg_to_png(svg_path, png_path, w, h)

    # Write map-zones.json
    zones_path = OUT_DIR / "map-zones.json"
    zones_path.write_text(json.dumps(MAP_ZONES, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Build composite preview & QA inspection sheet
    make_composite_preview()
    make_props_inspection_sheet()

    # Verify and print report
    rep = verify_outputs()
    comp_kb = round((OUT_DIR / "preview_campus_composite.png").stat().st_size / 1024, 1)
    print(json.dumps({"verification": rep, "preview_composite_kb": comp_kb}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
