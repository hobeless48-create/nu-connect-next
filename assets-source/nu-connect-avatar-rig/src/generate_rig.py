#!/usr/bin/env python3
"""
NU CONNECT — 2D Skeletal / Layered Rig Generator (Spine 2D style, v1.0.0)
Generates all 34 modular 512x512 PNG-RGBA rig parts in nu-connect-avatar-rig/:
  - 6 base body parts (head, torso, arm_l, arm_r, leg_l, leg_r)
  - 3 blink faces (face_01_happy__blink, face_02_wink__blink, face_03_focused__blink)
  - 25 outfit rig parts (5 outfits x 5 parts: torso, arm_l, arm_r, leg_l, leg_r)
  - rig-manifest.json matching the exact bone & part schema locked with @Dev
  - preview_rig_poses.png showing Idle (open + blink), Walk L, Walk R, Wave, Jump
    across all 5 outfits + dark #141B29 halo & joint-integrity check strip.

Does NOT modify nu-connect-avatar-poc/, nu-connect-avatar-expansion/,
nu-connect-map-assets/, or nu-connect-web/.
"""

import json
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

SRC_DIR = Path(__file__).resolve().parent
OUT_DIR = SRC_DIR.parent
ROOT_WORKSPACE = OUT_DIR.parent
V1_DIR = ROOT_WORKSPACE / "nu-connect-avatar-poc/assets/avatar"
V2_DIR = ROOT_WORKSPACE / "nu-connect-avatar-expansion"

W, H = 512, 512
ANCHOR_X, ANCHOR_Y = 256, 448

INK = "#4D2F2A"
INK_SOFT = "#7C5248"

# Exact bone hierarchy locked with @Dev
BONES = {
    "root":       {"parent": None,     "x": 256, "y": 448},
    "pelvis":     {"parent": "root",   "x": 256, "y": 384},
    "leg_l":      {"parent": "pelvis", "x": 238, "y": 386},
    "leg_r":      {"parent": "pelvis", "x": 274, "y": 386},
    "torso":      {"parent": "pelvis", "x": 256, "y": 380},
    "arm_l":      {"parent": "torso",  "x": 224, "y": 308},
    "arm_r":      {"parent": "torso",  "x": 288, "y": 308},
    "head":       {"parent": "torso",  "x": 256, "y": 296},
    "hair_back":  {"parent": "head",   "x": 256, "y": 178},
    "hair_front": {"parent": "head",   "x": 256, "y": 170},
}

SHARED_DEFS = """
  <defs>
    <!-- Skin gradients (warm creamy peach matching v1 body_base) -->
    <radialGradient id="skinFaceGrad" cx="44%" cy="36%" r="64%">
      <stop offset="0%" stop-color="#FFF6EE"/>
      <stop offset="64%" stop-color="#FFE4D3"/>
      <stop offset="100%" stop-color="#F6C8B2"/>
    </radialGradient>
    <linearGradient id="skinBodyGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#FFF2E8"/>
      <stop offset="58%" stop-color="#FFE1CE"/>
      <stop offset="100%" stop-color="#F4C3AC"/>
    </linearGradient>
    <linearGradient id="skinLegGrad" x1="25%" y1="0%" x2="75%" y2="100%">
      <stop offset="0%" stop-color="#F4C5AF"/>
      <stop offset="28%" stop-color="#FFE5D4"/>
      <stop offset="100%" stop-color="#F4C3AC"/>
    </linearGradient>

    <!-- Cheek & knee blush -->
    <radialGradient id="blushGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF789A" stop-opacity="0.60"/>
      <stop offset="52%" stop-color="#FF9DB6" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#FFB9CA" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="blushSoftGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF8DA8" stop-opacity="0.38"/>
      <stop offset="60%" stop-color="#FFB0C2" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#FFB9CA" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bodyBlushGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFA0B7" stop-opacity="0.36"/>
      <stop offset="100%" stop-color="#FFA0B7" stop-opacity="0"/>
    </radialGradient>

    <!-- NU Signature Orange & Gold -->
    <linearGradient id="nuOrangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFB854"/>
      <stop offset="52%" stop-color="#F58220"/>
      <stop offset="100%" stop-color="#D25D0D"/>
    </linearGradient>
    <linearGradient id="goldPinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF4B8"/>
      <stop offset="50%" stop-color="#F8BC36"/>
      <stop offset="100%" stop-color="#C87A14"/>
    </linearGradient>

    <!-- Outfit 01: NU Student Uniform -->
    <linearGradient id="shirtWhiteGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="66%" stop-color="#F8F7FC"/>
      <stop offset="100%" stop-color="#E3E3F0"/>
    </linearGradient>
    <linearGradient id="skirtNavyGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#3D4A6B"/>
      <stop offset="55%" stop-color="#2A334D"/>
      <stop offset="100%" stop-color="#1E253A"/>
    </linearGradient>
    <linearGradient id="shoeDarkGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#533B3D"/>
      <stop offset="52%" stop-color="#332225"/>
      <stop offset="100%" stop-color="#201417"/>
    </linearGradient>

    <!-- Outfit 02: NU Engineering Workshop -->
    <linearGradient id="workshopGrad" x1="18%" y1="0%" x2="82%" y2="100%">
      <stop offset="0%" stop-color="#A63248"/>
      <stop offset="52%" stop-color="#802034"/>
      <stop offset="100%" stop-color="#5A1322"/>
    </linearGradient>
    <linearGradient id="denimGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#6687B2"/>
      <stop offset="55%" stop-color="#4B6890"/>
      <stop offset="100%" stop-color="#364D6E"/>
    </linearGradient>
    <linearGradient id="sneakerOrangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFA94D"/>
      <stop offset="55%" stop-color="#F2781C"/>
      <stop offset="100%" stop-color="#C95409"/>
    </linearGradient>

    <!-- Outfit 03: Medical & Health Coat -->
    <linearGradient id="labCoatGrad" x1="18%" y1="0%" x2="82%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="62%" stop-color="#F5F8FC"/>
      <stop offset="100%" stop-color="#DCE5F0"/>
    </linearGradient>
    <linearGradient id="scrubMintGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#9BE5D4"/>
      <stop offset="55%" stop-color="#65C4B1"/>
      <stop offset="100%" stop-color="#48A291"/>
    </linearGradient>
    <linearGradient id="medPantsGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#4A5C75"/>
      <stop offset="55%" stop-color="#344257"/>
      <stop offset="100%" stop-color="#253042"/>
    </linearGradient>
    <linearGradient id="medShoeGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="68%" stop-color="#EEF5F7"/>
      <stop offset="100%" stop-color="#D1E4E6"/>
    </linearGradient>
    <linearGradient id="metalSilverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="48%" stop-color="#C8D4E0"/>
      <stop offset="100%" stop-color="#8797A8"/>
    </linearGradient>

    <!-- Outfit 04: NU Street Hoodie -->
    <linearGradient id="hoodieOrangeGrad" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#FFA94D"/>
      <stop offset="48%" stop-color="#F58220"/>
      <stop offset="100%" stop-color="#CE580D"/>
    </linearGradient>
    <linearGradient id="hoodieCreamGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="65%" stop-color="#F8EDE0"/>
      <stop offset="100%" stop-color="#E5D3BE"/>
    </linearGradient>
    <linearGradient id="joggerGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#585D70"/>
      <stop offset="55%" stop-color="#3E4354"/>
      <stop offset="100%" stop-color="#2C303D"/>
    </linearGradient>
    <linearGradient id="streetShoeGrad" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#FFF9F0"/>
      <stop offset="60%" stop-color="#EFE4D6"/>
      <stop offset="100%" stop-color="#D7C6B4"/>
    </linearGradient>

    <!-- Outfit 05: Tha Pho Cafe Casual -->
    <linearGradient id="matchaCardiganGrad" x1="18%" y1="0%" x2="82%" y2="100%">
      <stop offset="0%" stop-color="#C9E8BB"/>
      <stop offset="52%" stop-color="#98C988"/>
      <stop offset="100%" stop-color="#75A668"/>
    </linearGradient>
    <linearGradient id="latteSkirtGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#E5C7A8"/>
      <stop offset="55%" stop-color="#C9A27E"/>
      <stop offset="100%" stop-color="#A8805D"/>
    </linearGradient>
    <linearGradient id="loaferCaramelGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#B87A54"/>
      <stop offset="55%" stop-color="#8F5534"/>
      <stop offset="100%" stop-color="#6B3B21"/>
    </linearGradient>
    <linearGradient id="toteCanvasGrad" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF7"/>
      <stop offset="65%" stop-color="#F5EADB"/>
      <stop offset="100%" stop-color="#E3D2BE"/>
    </linearGradient>

    <filter id="softBlur2" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.0"/>
    </filter>
  </defs>
"""


def wrap_svg(inner: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
        f'viewBox="0 0 {W} {H}">\n'
        f"{SHARED_DEFS}\n"
        f"{inner}\n"
        f"</svg>\n"
    )


# ===========================================================================
# 1. BASE BODY RIG PARTS (6 files)
# Draw order: leg_l -> leg_r -> arm_l -> arm_r -> torso -> head
# ===========================================================================

RIG_BASE_HEAD = f"""
  <g id="rig-base-head">
    <!-- Left ear (closer in 3/4) -->
    <path d="
      M 176,227
      C 162,228 159,248 166,258
      C 172,265 180,263 182,256 Z"
      fill="#FFE2CF" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 174,237 C 169,240 169,249 175,253"
      fill="none" stroke="#D89885" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Right ear (tucked back in 3/4) -->
    <path d="
      M 336,229
      C 345,231 347,247 341,255
      C 338,260 332,260 330,254 Z"
      fill="#F6CCB6" stroke="{INK}" stroke-width="2.9" stroke-linejoin="round"/>
    <path d="M 336,238 C 340,241 340,248 336,251"
      fill="none" stroke="#D29280" stroke-width="2" stroke-linecap="round"/>

    <!-- Signature LINE PLAY 3/4 squishy-mochi head (chin rests cleanly on neck pivot 256, 296) -->
    <path d="
      M 255,130
      C 304,130 337,161 339,209
      C 340,231 342,252 334,269
      C 323,288 296,296 260,296
      C 221,296 190,289 177,270
      C 169,253 171,232 173,210
      C 176,162 208,130 255,130 Z"
      fill="url(#skinFaceGrad)" stroke="{INK}" stroke-width="3.2"
      stroke-linejoin="round"/>

    <!-- Soft cel shadow along lower jaw -->
    <path d="
      M 185,272
      C 202,289 231,294 260,294
      C 290,294 316,288 330,270
      C 315,283 289,289 260,289
      C 229,289 201,283 185,272 Z"
      fill="#EBB198" opacity="0.46"/>
    <!-- Subtle bang shadow on forehead -->
    <path d="
      M 184,187
      Q 222,206 258,203
      Q 295,205 330,188
      Q 295,195 258,193
      Q 220,196 184,187 Z"
      fill="#E5A790" opacity="0.30" filter="url(#softBlur2)"/>

    <!-- Subtle warm base cheek glow -->
    <ellipse cx="199" cy="260" rx="18" ry="10" fill="url(#bodyBlushGrad)"/>
    <ellipse cx="316" cy="260" rx="16" ry="9.5" fill="url(#bodyBlushGrad)"/>
  </g>
"""

RIG_BASE_TORSO = f"""
  <g id="rig-base-torso">
    <!-- Torso body (armless/legless; ends cleanly at y=380 so trousers/hoodie/skirts cover 100%) -->
    <path d="
      M 244,296
      L 268,296
      C 278,299 287,304 290,314
      C 292,332 292,354 289,371
      C 288,378 276,381 256,381
      C 236,381 224,378 223,371
      C 220,354 220,332 222,314
      C 225,304 234,299 244,296 Z"
      fill="url(#skinBodyGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round"/>

    <!-- Clean pastel base undergarments strictly inside torso (y=306..379) -->
    <path d="
      M 234,306
      L 242,306 L 244,320
      Q 257,325 270,320
      L 272,306 L 280,306
      L 284,322 C 287,338 287,352 286,362
      Q 257,367 226,362
      C 225,352 225,338 229,322 Z"
      fill="#FFF6F0" stroke="#D8B9B2" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="
      M 226,360
      Q 257,365 286,360
      L 286,373
      C 283,379 270,380 261,378
      L 256,374 L 251,378
      C 242,380 229,379 226,373 Z"
      fill="#FBE4E6" stroke="#D9A8B0" stroke-width="1.8" stroke-linejoin="round"/>

    <!-- Continuous Neck extending upward to y=276 behind rig_base_head so head tilt/nod never gaps -->
    <path d="
      M 244,282
      C 244,274 268,274 268,282
      L 268,302
      C 268,307 244,307 244,302 Z"
      fill="#F7CCB5" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Chin cast shadow -->
    <ellipse cx="256" cy="294" rx="13" ry="6" fill="#E3A991" opacity="0.68"/>
  </g>
"""

# Left arm (viewer's left) — Ball-joint shoulder cap centered precisely at pivot (224, 308), r ~ 10px
RIG_BASE_ARM_L = f"""
  <g id="rig-base-arm-l">
    <path d="
      M 224,298
      C 231,298 235,304 234,312
      C 233,319 231,326 228,334
      C 225,343 223,353 222,362
      C 221,371 214,376 208,374
      C 201,372 198,362 200,351
      C 203,334 208,318 214,308
      C 216,302 219,298 224,298 Z"
      fill="url(#skinBodyGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>
    <!-- Cute inner thumb crease -->
    <path d="M 216,362 C 219,364 219,368 215,370"
      fill="none" stroke="{INK}" stroke-width="1.9" stroke-linecap="round"/>
  </g>
"""

# Right arm (viewer's right) — Ball-joint shoulder cap centered precisely at pivot (288, 308), r ~ 10px
RIG_BASE_ARM_R = f"""
  <g id="rig-base-arm-r">
    <path d="
      M 288,298
      C 293,298 296,302 299,308
      C 304,319 309,334 311,349
      C 313,360 311,369 305,372
      C 299,375 293,370 291,361
      C 289,351 286,339 282,328
      C 280,321 278,315 278,309
      C 278,302 282,298 288,298 Z"
      fill="url(#skinBodyGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>
    <!-- Cute inner thumb crease -->
    <path d="M 297,361 C 294,363 294,367 298,369"
      fill="none" stroke="{INK}" stroke-width="1.9" stroke-linecap="round"/>
  </g>
"""

# Left leg — Rounded hip ball-joint cap extending up to y=368 around pivot (238, 386)
RIG_BASE_LEG_L = f"""
  <g id="rig-base-leg-l">
    <path d="
      M 238,368
      C 246,368 251,374 250,386
      C 249,398 247,412 247,424
      C 247,433 250,441 248,444
      C 244,447 230,447 226,445
      C 223,442 225,438 225,431
      C 224,415 224,394 226,381
      C 227,373 231,368 238,368 Z"
      fill="url(#skinLegGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>
    <ellipse cx="237" cy="408" rx="6.5" ry="3.8" fill="url(#bodyBlushGrad)"/>
  </g>
"""

# Right leg — Rounded hip ball-joint cap extending up to y=368 around pivot (274, 386)
RIG_BASE_LEG_R = f"""
  <g id="rig-base-leg-r">
    <path d="
      M 274,368
      C 281,368 285,373 286,381
      C 288,394 289,414 289,430
      C 290,437 295,441 292,444
      C 289,447 275,447 270,445
      C 266,442 266,435 266,426
      C 266,410 264,395 263,384
      C 262,374 267,368 274,368 Z"
      fill="url(#skinLegGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>
    <ellipse cx="277" cy="408" rx="6.5" ry="3.8" fill="url(#bodyBlushGrad)"/>
  </g>
"""


# ===========================================================================
# 2. BLINK FACES (3 files)
# ===========================================================================

FACE_01_HAPPY_BLINK = f"""
  <g id="face-01-happy-blink">
    <!-- Exact rosy cheek blush & gloss highlights from face_01_happy -->
    <ellipse cx="199" cy="260" rx="20" ry="11" fill="url(#blushGrad)"/>
    <ellipse cx="317" cy="260" rx="18" ry="10.5" fill="url(#blushGrad)"/>
    <ellipse cx="193" cy="257" rx="3.3" ry="1.8" fill="#FFFFFF" opacity="0.72" transform="rotate(-12 193 257)"/>
    <ellipse cx="322" cy="257" rx="2.9" ry="1.7" fill="#FFFFFF" opacity="0.70" transform="rotate(12 322 257)"/>

    <!-- Left closed happy-arc blink (centered 222, 240, plush LINE PLAY curve) -->
    <g id="eye-left-blink">
      <path d="
        M 203,241
        C 211,226 232,226 240,240
        C 231,233 212,233 203,241 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
      <!-- Soft outer lashes -->
      <path d="M 206,237 C 202,235 198,233 195,232" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M 204,240 C 200,240 197,240 195,240" stroke="{INK}" stroke-width="1.9" stroke-linecap="round"/>
      <!-- Soft happy cheek crease beneath closed lid -->
      <path d="M 210,248 Q 222,244 234,248" fill="none" stroke="#D19488" stroke-width="1.6" stroke-linecap="round" opacity="0.70"/>
    </g>

    <!-- Right closed happy-arc blink (centered 297, 240, slightly narrower in 3/4) -->
    <g id="eye-right-blink">
      <path d="
        M 280,240
        C 288,226 307,226 315,241
        C 306,233 289,233 280,240 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M 312,237 C 316,235 319,233 322,232" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M 314,240 C 317,240 320,240 322,240" stroke="{INK}" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M 286,248 Q 297,244 308,248" fill="none" stroke="#D19488" stroke-width="1.6" stroke-linecap="round" opacity="0.70"/>
    </g>

    <!-- Gently lowered warm eyebrows -->
    <path d="M 209,211 Q 222,206 234,210"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>
    <path d="M 285,210 Q 297,206 308,211"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>

    <!-- Tiny button nose -->
    <ellipse cx="262" cy="254" rx="2.0" ry="1.3" fill="#D59582"/>

    <!-- Exact sweet happy smile from face_01_happy -->
    <path d="
      M 251,266
      Q 261,270 271,266
      C 270,277 252,277 251,266 Z"
      fill="#E56C7E" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 255,272 Q 261,269 267,272 C 265,275 257,275 255,272 Z"
      fill="#FFA3B5"/>
  </g>
"""

FACE_02_WINK_BLINK = f"""
  <g id="face-02-wink-blink">
    <!-- Exact extra rosy cheek blush + cute anime hash lines from face_02_wink -->
    <ellipse cx="198" cy="260" rx="22" ry="11.5" fill="url(#blushGrad)"/>
    <ellipse cx="316" cy="260" rx="20" ry="11" fill="url(#blushGrad)"/>
    <line x1="189" y1="262" x2="193" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    <line x1="196" y1="262" x2="200" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    <line x1="312" y1="262" x2="316" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    <line x1="319" y1="262" x2="323" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>

    <!-- Left eye softly closed to match right wink curve -->
    <g id="eye-left-wink-blink">
      <path d="
        M 202,238
        C 211,225 231,225 240,239
        C 231,231 212,231 202,238 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M 205,234 C 201,231 198,230 195,229" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 203,238 C 199,237 196,237 194,237" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M 210,246 Q 221,242 233,246" fill="none" stroke="#D19488" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
    </g>

    <!-- Right eye exact playful wink arc from face_02_wink -->
    <g id="eye-right-wink-blink">
      <path d="
        M 280,239
        C 288,225 307,225 316,238
        C 307,231 289,231 280,239 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M 313,234 C 317,231 320,230 323,229" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 315,238 C 319,237 322,237 324,237" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M 287,246 Q 297,242 308,246" fill="none" stroke="#D19488" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
    </g>

    <!-- Softly relaxed playful eyebrows -->
    <path d="M 208,208 Q 222,202 235,207"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>
    <path d="M 285,209 Q 298,205 309,211"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>

    <!-- Tiny button nose -->
    <ellipse cx="262" cy="254" rx="2.0" ry="1.3" fill="#D59582"/>

    <!-- Exact cheeky ":3" open smile from face_02_wink -->
    <path d="
      M 248,266
      Q 255,270 261,265
      Q 267,270 274,265
      C 272,278 250,278 248,266 Z"
      fill="#E56C7E" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 254,273 Q 261,269 268,273 C 266,276 256,276 254,273 Z"
      fill="#FFA6B8"/>
  </g>
"""

FACE_03_FOCUSED_BLINK = f"""
  <g id="face-03-focused-blink">
    <!-- Exact subtle warm cheek tint from face_03_focused -->
    <ellipse cx="199" cy="260" rx="17" ry="9" fill="url(#blushSoftGrad)"/>
    <ellipse cx="316" cy="260" rx="15" ry="8.5" fill="url(#blushSoftGrad)"/>

    <!-- Left calm cool closed eyelid (serene sleek downward curve) -->
    <g id="eye-left-focused-blink">
      <path d="
        M 203,240
        C 212,248 231,248 240,241
        C 231,244 212,244 203,240 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M 203,240 L 198,238" stroke="{INK}" stroke-width="2.1" stroke-linecap="round"/>
      <!-- Subtle upper eyelid crease -->
      <path d="M 209,232 Q 222,230 236,233" fill="none" stroke="#C59082" stroke-width="1.4" stroke-linecap="round" opacity="0.78"/>
    </g>

    <!-- Right calm cool closed eyelid (3/4 slightly narrower) -->
    <g id="eye-right-focused-blink">
      <path d="
        M 280,241
        C 289,248 306,248 315,240
        C 306,244 289,244 280,241 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M 315,240 L 319,238" stroke="{INK}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M 284,233 Q 297,230 309,232" fill="none" stroke="#C59082" stroke-width="1.4" stroke-linecap="round" opacity="0.78"/>
    </g>

    <!-- Composed cool eyebrows (relaxed 1.5px) -->
    <path d="M 207,214 Q 222,213 237,217"
      fill="none" stroke="#643A2E" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 283,217 Q 297,213 311,214"
      fill="none" stroke="#643A2E" stroke-width="3.2" stroke-linecap="round"/>

    <!-- Tiny button nose -->
    <ellipse cx="262" cy="254" rx="2.0" ry="1.3" fill="#D59582"/>

    <!-- Exact cool confident side-smile from face_03_focused -->
    <path d="M 251,269 Q 262,272 272,265"
      fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M 270,264 Q 272.5,264.5 273.5,266"
      fill="none" stroke="#D59082" stroke-width="1.4" stroke-linecap="round"/>
  </g>
"""


# ===========================================================================
# 3. OUTFIT RIG PARTS (5 outfits x 5 parts = 25 files)
# ===========================================================================

# --- OUTFIT 01: NU Student Uniform ---
OUTFIT_01_TORSO = f"""
  <g id="outfit-01-torso">
    <!-- Pleated Dark Navy NU Student Skirt -->
    <path d="
      M 222,354
      Q 257,359 290,354
      L 305,394
      C 293,402 277,405 257,405
      C 237,405 220,402 208,394 Z"
      fill="url(#skirtNavyGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 232,359 L 222,399" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 245,361 L 241,403" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 259,361 L 260,404" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 272,361 L 277,403" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 283,359 L 293,399" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 237,364 L 230,398" stroke="#596A96" stroke-width="2.6" stroke-linecap="round" opacity="0.50"/>
    <path d="M 265,364 L 268,401" stroke="#596A96" stroke-width="2.6" stroke-linecap="round" opacity="0.50"/>
    <path d="M 212,392 Q 257,404 301,392" fill="none" stroke="#4D5C82" stroke-width="1.5" opacity="0.5"/>

    <!-- Waistband & NU gold belt buckle -->
    <path d="M 222,352 Q 257,358 290,352 L 291,361 Q 257,367 221,361 Z"
      fill="#1E253B" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="253" y="355" width="12" height="9" rx="2.2"
      fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1.8"/>
    <circle cx="259" cy="359.5" r="1.8" fill="#F58220"/>

    <!-- Crisp White Student Blouse Torso (clean rounded shoulders, no sleeves) -->
    <path d="
      M 241,298
      L 271,298
      C 282,300 289,305 291,315
      L 290,354
      Q 257,361 222,354
      L 221,315
      C 223,305 230,300 241,298 Z"
      fill="url(#shirtWhiteGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- Soft pastel fabric folds -->
    <path d="M 230,336 Q 235,345 238,352" fill="none" stroke="#D4D2E6" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M 284,336 Q 279,344 276,352" fill="none" stroke="#D4D2E6" stroke-width="2.1" stroke-linecap="round"/>

    <!-- Placket & pearl buttons -->
    <line x1="259" y1="312" x2="259" y2="354" stroke="#DAD8EA" stroke-width="2"/>
    <circle cx="259" cy="336" r="1.9" fill="#B9B8D4"/>
    <circle cx="259" cy="347" r="1.9" fill="#B9B8D4"/>

    <!-- Neat rounded student collar -->
    <path d="
      M 241,298
      L 234,310 L 249,317 L 258,311
      L 266,317 L 279,310 L 271,298
      Q 257,305 241,298 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>

    <!-- NU Ribbon Tie -->
    <path d="M 254,310 L 246,328 L 253,330 L 258,314 Z"
      fill="#2B3654" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 263,310 L 271,328 L 264,330 L 260,314 Z"
      fill="#2B3654" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <line x1="248" y1="325" x2="253" y2="327" stroke="#FFA33E" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="264" y1="327" x2="269" y2="325" stroke="#FFA33E" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M 257,311 C 247,306 241,313 246,319 C 250,322 255,318 258,314 Z"
      fill="#35446A" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 261,311 C 271,306 277,313 272,319 C 268,322 263,318 260,314 Z"
      fill="#35446A" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="259" cy="313" r="4.6" fill="url(#nuOrangeGrad)" stroke="{INK}" stroke-width="2"/>
    <circle cx="257.8" cy="311.8" r="1.4" fill="#FFF4D4"/>

    <!-- NU Campus Crest Pin -->
    <g transform="translate(276, 326)">
      <path d="M 0,-6 L 5,-3 L 4,4 L 0,7 L -4,4 L -5,-3 Z"
        fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="0" cy="0" r="2.2" fill="#F58220"/>
      <circle cx="-1" cy="-1.5" r="0.9" fill="#FFF9D6"/>
    </g>
  </g>
"""

OUTFIT_01_ARM_L = f"""
  <g id="outfit-01-arm-l">
    <!-- Short blouse sleeve with rounded ball-joint shoulder cap centered at (224, 308) -->
    <path d="
      M 224,297.5
      C 232,297.5 236,303 235,311
      C 234,318 231,326 226,337
      Q 212,342 199,337
      C 201,323 206,310 213,303
      C 216,299.5 220,297.5 224,297.5 Z"
      fill="url(#shirtWhiteGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 201,333 Q 213,337 224,333" fill="none" stroke="#D2D2E6" stroke-width="1.8" stroke-linecap="round"/>
  </g>
"""

OUTFIT_01_ARM_R = f"""
  <g id="outfit-01-arm-r">
    <!-- Short blouse sleeve with rounded ball-joint shoulder cap centered at (288, 308) -->
    <path d="
      M 288,297.5
      C 292,297.5 296,299.5 299,303
      C 305,310 310,323 311,336
      Q 300,341 286,337
      C 282,326 279,318 277,311
      C 276,303 280,297.5 288,297.5 Z"
      fill="url(#shirtWhiteGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 288,333 Q 300,336 310,332" fill="none" stroke="#D2D2E6" stroke-width="1.8" stroke-linecap="round"/>
  </g>
"""

OUTFIT_01_LEG_L = f"""
  <g id="outfit-01-leg-l">
    <!-- Left white crew sock -->
    <path d="
      M 223,413
      Q 236,417 249,413
      L 249,436 L 223,436 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 224,418 Q 236,421 248,418" fill="none" stroke="#DCD9EC" stroke-width="1.8"/>
    <path d="M 226,423 L 226,433" stroke="#E8E4F2" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Left glossy Mary Jane shoe -->
    <path d="
      M 222,431
      C 220,435 218,441 220,445
      C 223,448 247,448 251,445
      C 254,442 251,435 248,431
      C 242,435 229,435 222,431 Z"
      fill="url(#shoeDarkGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 222,435 Q 236,439 248,435" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 222,435 Q 236,439 248,435" fill="none" stroke="#533D40" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="225" cy="436" r="2.2" fill="#F8C246" stroke="{INK}" stroke-width="1"/>
    <ellipse cx="235" cy="442" rx="6.5" ry="2.2" fill="#FFFFFF" opacity="0.30"/>
  </g>
"""

OUTFIT_01_LEG_R = f"""
  <g id="outfit-01-leg-r">
    <!-- Right white crew sock -->
    <path d="
      M 264,413
      Q 277,417 290,413
      L 290,436 L 264,436 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 265,418 Q 277,421 289,418" fill="none" stroke="#DCD9EC" stroke-width="1.8"/>
    <path d="M 268,423 L 268,433" stroke="#E8E4F2" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Right glossy Mary Jane shoe -->
    <path d="
      M 265,431
      C 263,435 262,443 266,446
      C 270,448 294,448 297,444
      C 299,440 295,434 291,431
      C 284,435 271,435 265,431 Z"
      fill="url(#shoeDarkGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 265,435 Q 279,439 292,435" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 265,435 Q 279,439 292,435" fill="none" stroke="#533D40" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="289" cy="436" r="2.2" fill="#F8C246" stroke="{INK}" stroke-width="1"/>
    <ellipse cx="283" cy="442" rx="6.5" ry="2.2" fill="#FFFFFF" opacity="0.30"/>
  </g>
"""


# --- OUTFIT 02: NU Engineering Workshop ---
OUTFIT_02_TORSO = f"""
  <g id="outfit-02-torso">
    <!-- Seamless denim waistband/pelvis bridge behind jacket hem (covers rig_base_torso 100%, blends into denim legs) -->
    <path d="
      M 220,362
      L 292,362
      L 292,379
      C 290,384 275,386 256,386
      C 237,386 222,384 220,379 Z"
      fill="url(#denimGrad)"/>
    <path d="M 220,364 L 220,379 M 292,364 L 292,379" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M 257,374 L 257,384" stroke="#2D405C" stroke-width="2" stroke-linecap="round" opacity="0.65"/>

    <!-- Inner cream-white campus tee visible at V-neck & center gap -->
    <path d="
      M 241,299 Q 257,308 271,299
      L 272,374 L 240,374 Z"
      fill="#FFF9F2" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M 244,305 Q 257,312 269,305" fill="none" stroke="#E5D5C6" stroke-width="2"/>

    <!-- Maroon workshop jacket left front panel -->
    <path d="
      M 242,298
      L 228,302
      C 220,305 217,312 216,322
      L 214,373
      Q 234,378 255,376
      L 255,321 L 242,298 Z"
      fill="url(#workshopGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Maroon workshop jacket right front panel -->
    <path d="
      M 271,298
      L 284,302
      C 292,305 295,312 296,322
      L 297,373
      Q 279,378 263,376
      L 263,321 L 271,298 Z"
      fill="url(#workshopGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- NU Orange-Gold piping stripes along front placket -->
    <line x1="250.5" y1="322" x2="250.5" y2="373" stroke="#FFA83E" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="267.5" y1="322" x2="267.5" y2="373" stroke="#FFA83E" stroke-width="2.6" stroke-linecap="round"/>

    <!-- Structured workshop shirt collar lapels -->
    <path d="M 242,298 L 232,309 L 247,321 L 254,317 Z"
      fill="#96283E" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M 271,298 L 281,309 L 269,321 L 263,317 Z"
      fill="#96283E" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>

    <!-- Utility chest pockets + golden pen + NU orange-gold faculty patch -->
    <rect x="223" y="331" width="19" height="17" rx="3"
      fill="#6B192A" stroke="{INK}" stroke-width="2"/>
    <line x1="223" y1="336" x2="242" y2="336" stroke="{INK}" stroke-width="1.8"/>
    <line x1="228" y1="326" x2="228" y2="336" stroke="#FFC94A" stroke-width="2.5" stroke-linecap="round"/>

    <rect x="273" y="331" width="18" height="17" rx="3"
      fill="#6B192A" stroke="{INK}" stroke-width="2"/>
    <line x1="273" y1="336" x2="291" y2="336" stroke="{INK}" stroke-width="1.8"/>
    <rect x="273" y="320" width="18" height="7.5" rx="2.5"
      fill="url(#nuOrangeGrad)" stroke="{INK}" stroke-width="1.5"/>
    <line x1="276" y1="323.8" x2="288" y2="323.8" stroke="#FFF4CF" stroke-width="1.7" stroke-linecap="round"/>

    <!-- Bottom jacket hem shadow -->
    <path d="M 216,368 Q 235,372 253,370" fill="none" stroke="#4D0F1C" stroke-width="2"/>
    <path d="M 265,370 Q 281,372 296,368" fill="none" stroke="#4D0F1C" stroke-width="2"/>
  </g>
"""

OUTFIT_02_ARM_L = f"""
  <g id="outfit-02-arm-l">
    <!-- Left 3/4 workshop sleeve with circular shoulder cap at (224, 308), leaves hand clear for Thai Tea -->
    <path d="
      M 224,297
      C 232,297 236,303 235,311
      C 234,319 229,333 223,354
      Q 208,358 195,353
      C 197,332 203,314 212,304
      C 216,299 220,297 224,297 Z"
      fill="url(#workshopGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 195,347 Q 208,352 223,348 L 222,355 Q 208,359 195,354 Z"
      fill="#F58220" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 205,320 Q 201,332 201,343" fill="none" stroke="#C75469" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
  </g>
"""

OUTFIT_02_ARM_R = f"""
  <g id="outfit-02-arm-r">
    <!-- Right 3/4 workshop sleeve with circular shoulder cap at (288, 308) -->
    <path d="
      M 288,297
      C 292,297 296,299 300,304
      C 308,314 313,332 315,353
      Q 303,358 288,354
      C 283,333 279,319 277,311
      C 276,303 280,297 288,297 Z"
      fill="url(#workshopGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 288,348 Q 302,352 315,347 L 315,354 Q 302,359 289,355 Z"
      fill="#F58220" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
  </g>
"""

OUTFIT_02_LEG_L = f"""
  <g id="outfit-02-leg-l">
    <!-- Left chunky NU orange-white sneaker (sole on y=448) -->
    <path d="
      M 221,426
      L 249,426
      C 252,432 253,440 251,445
      C 247,448 222,448 217,445
      C 215,440 218,432 221,426 Z"
      fill="url(#sneakerOrangeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 217,442 Q 234,445 251,442 L 250,446 C 245,448 223,448 218,446 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 239,439 C 242,434 248,434 250,439" fill="#FFF8F0" stroke="{INK}" stroke-width="1.6"/>
    <line x1="230" y1="431" x2="241" y2="431" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="231" y1="435" x2="242" y2="435" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Left denim leg: true circular hip ball-joint cap centered at (238, 386), r=21px (top y=365, inner x=259) -->
    <path d="
      M 238,365
      C 250,365 259,374 259,386
      C 259,394 253,402 251,412
      L 249,428
      L 219,428
      C 217,410 217,396 217,386
      C 217,374 226,365 238,365 Z"
      fill="url(#denimGrad)"/>
    <!-- Crisp outer & inner leg ink outlines (outer wraps up hip curve to y=369 so wide stride never loses ink!) -->
    <path d="
      M 221,369
      C 217,376 217,398 219,428
      L 249,428
      C 251,412 253,399 257,390"
      fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <!-- Soft denim highlight -->
    <path d="M 228,378 Q 230,400 228,419" stroke="#85A6D1" stroke-width="2.8" stroke-linecap="round" opacity="0.48"/>
    <!-- Rolled denim cuff -->
    <rect x="218" y="420" width="32" height="9" rx="3" fill="#8EADCE" stroke="{INK}" stroke-width="2.4"/>
  </g>
"""

OUTFIT_02_LEG_R = f"""
  <g id="outfit-02-leg-r">
    <!-- Right chunky NU orange-white sneaker -->
    <path d="
      M 264,426
      L 292,426
      C 295,432 300,440 298,445
      C 293,448 267,448 264,445
      C 262,440 262,432 264,426 Z"
      fill="url(#sneakerOrangeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 264,442 Q 281,445 298,442 L 297,446 C 292,448 269,448 265,446 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 285,439 C 288,434 294,434 297,439" fill="#FFF8F0" stroke="{INK}" stroke-width="1.6"/>
    <line x1="274" y1="431" x2="285" y2="431" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="275" y1="435" x2="286" y2="435" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Right denim leg: circular hip ball-joint cap centered at (274, 386), r=21px (top y=365, inner x=253) -->
    <path d="
      M 274,365
      C 286,365 295,374 295,386
      C 295,396 295,410 293,428
      L 263,428
      L 261,412
      C 259,402 253,394 253,386
      C 253,374 262,365 274,365 Z"
      fill="url(#denimGrad)"/>
    <!-- Crisp outer & inner leg ink outlines -->
    <path d="
      M 257,390
      C 260,399 262,412 263,428
      L 293,428
      C 295,398 295,376 291,369"
      fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <!-- Subtle denim fly hint at inner crease -->
    <path d="M 257,378 L 257,389" stroke="#2D405C" stroke-width="2.1" stroke-linecap="round" opacity="0.65"/>
    <path d="M 284,378 Q 282,400 284,419" stroke="#85A6D1" stroke-width="2.8" stroke-linecap="round" opacity="0.48"/>
    <rect x="262" y="420" width="32" height="9" rx="3" fill="#8EADCE" stroke="{INK}" stroke-width="2.4"/>
  </g>
"""


# --- OUTFIT 03: NU Medical & Health Coat ---
OUTFIT_03_TORSO = f"""
  <g id="outfit-03-torso">
    <!-- Seamless slate-navy trouser waistband/pelvis bridge behind scrub & lab coat (covers rig_base_torso 100%) -->
    <path d="
      M 221,364
      L 291,364
      L 291,381
      C 289,385 274,387 256,387
      C 238,387 223,385 221,381 Z"
      fill="url(#medPantsGrad)"/>

    <!-- Inner Mint Medical Scrub Top -->
    <path d="
      M 238,298
      Q 257,308 274,298
      L 284,376
      Q 257,382 228,376 Z"
      fill="url(#scrubMintGrad)" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M 244,300 L 258,318 L 270,300" fill="none" stroke="#3D8C7D" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M 244,300 L 258,314 L 270,300 Q 257,305 244,300 Z" fill="#FFE4D3" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>

    <!-- NU Orange Lanyard & Clinical ID Card -->
    <path d="M 247,301 L 257,336 L 268,301" fill="none" stroke="#F58220" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 247,301 L 257,336 L 268,301" fill="none" stroke="#FFD28A" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="254.5" y="335" width="5" height="5" rx="1.2" fill="url(#metalSilverGrad)" stroke="{INK}" stroke-width="1.2"/>
    <rect x="249" y="340" width="16" height="21" rx="2.8" fill="#FFFFFF" stroke="{INK}" stroke-width="1.8"/>
    <rect x="249" y="340" width="16" height="5.5" rx="2" fill="#F58220"/>
    <rect x="251.5" y="347.5" width="5.5" height="6.5" rx="1" fill="#A9DDD2" stroke="#538D83" stroke-width="0.9"/>
    <line x1="258.5" y1="349.5" x2="263" y2="349.5" stroke="#8C9DB0" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="258.5" y1="352.5" x2="262.5" y2="352.5" stroke="#8C9DB0" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="252" y1="357.5" x2="262.5" y2="357.5" stroke="#C5D2DF" stroke-width="1.4" stroke-linecap="round"/>

    <!-- Crisp White Lab Coat Panels -->
    <path d="
      M 241,298
      L 228,302
      C 220,305 217,312 216,322
      L 210,393
      Q 230,399 249,396
      L 249,322 L 241,298 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="
      M 271,298
      L 284,302
      C 292,305 295,312 296,322
      L 302,393
      Q 284,399 267,396
      L 267,322 L 271,298 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <path d="M 218,354 Q 216,374 215,390" fill="none" stroke="#CBD8E6" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M 294,354 Q 296,374 297,390" fill="none" stroke="#CBD8E6" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Lapels -->
    <path d="M 241,298 L 228,311 L 235,315 L 231,320 L 248,334 L 248,317 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 271,298 L 284,311 L 277,315 L 281,320 L 267,334 L 267,317 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- Hip pockets -->
    <path d="M 216,363 L 237,363 L 237,381 Q 226.5,384 216,381 Z"
      fill="#F2F6FA" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 276,363 L 296,363 L 296,381 Q 286,384 276,381 Z"
      fill="#F2F6FA" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>

    <!-- Upper chest pocket + NU pin + pen -->
    <rect x="280" y="330" width="14" height="14" rx="2.5"
      fill="#F2F6FA" stroke="{INK}" stroke-width="1.8"/>
    <line x1="284" y1="324" x2="284" y2="333" stroke="#F58220" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="290" cy="337" r="2.3" fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1.1"/>

    <!-- Coat buttons -->
    <circle cx="244" cy="353" r="2.1" fill="#D4DFEC" stroke="{INK}" stroke-width="1.2"/>
    <circle cx="244" cy="370" r="2.1" fill="#D4DFEC" stroke="{INK}" stroke-width="1.2"/>

    <!-- Draped Stethoscope -->
    <path d="M 239,301 C 231,309 229,324 233,341 C 235,349 239,353 242,352"
      fill="none" stroke="{INK}" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M 239,301 C 231,309 229,324 233,341 C 235,349 239,353 242,352"
      fill="none" stroke="#364A6B" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 272,301 C 278,310 279,324 277,340 C 276,348 275,353 273,356"
      fill="none" stroke="{INK}" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M 272,301 C 278,310 279,324 277,340 C 276,348 275,353 273,356"
      fill="none" stroke="#364A6B" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 236,342 L 231,352 M 239,343 L 243,352" stroke="#B7C5D4" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="230.5" cy="353" r="2.6" fill="#2A3548" stroke="{INK}" stroke-width="1.2"/>
    <circle cx="243.5" cy="353" r="2.6" fill="#2A3548" stroke="{INK}" stroke-width="1.2"/>
    <circle cx="273" cy="357" r="6.2" fill="url(#metalSilverGrad)" stroke="{INK}" stroke-width="2"/>
    <circle cx="273" cy="357" r="3.2" fill="#EBF4F8" stroke="#7E91A6" stroke-width="1"/>
    <circle cx="271.5" cy="355.5" r="1.2" fill="#FFFFFF"/>
  </g>
"""

OUTFIT_03_ARM_L = f"""
  <g id="outfit-03-arm-l">
    <path d="
      M 224,297
      C 232,297 236,303 235,311
      C 234,319 229,333 223,354
      Q 208,358 195,353
      C 197,332 203,314 212,304
      C 216,299 220,297 224,297 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 196,348 Q 209,353 222,349" fill="none" stroke="#C7D6E4" stroke-width="2" stroke-linecap="round"/>
  </g>
"""

OUTFIT_03_ARM_R = f"""
  <g id="outfit-03-arm-r">
    <path d="
      M 288,297
      C 292,297 296,299 300,304
      C 308,314 313,332 315,353
      Q 303,358 288,354
      C 283,333 279,319 277,311
      C 276,303 280,297 288,297 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,349 Q 302,353 314,348" fill="none" stroke="#C7D6E4" stroke-width="2" stroke-linecap="round"/>
  </g>
"""

OUTFIT_03_LEG_L = f"""
  <g id="outfit-03-leg-l">
    <!-- Left clinical white-mint sneaker -->
    <path d="
      M 221,426
      L 249,426
      C 252,432 253,440 251,445
      C 247,448 222,448 217,445
      C 215,440 218,432 221,426 Z"
      fill="url(#medShoeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 217,442 Q 234,445 251,442 L 250,446 C 245,448 223,448 218,446 Z"
      fill="#7AD6C4" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M 220,436 Q 234,439 249,436" fill="none" stroke="#9EE3D5" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="230" y1="431" x2="241" y2="431" stroke="#62BFA9" stroke-width="2" stroke-linecap="round"/>
    <line x1="231" y1="435" x2="242" y2="435" stroke="#62BFA9" stroke-width="2" stroke-linecap="round"/>

    <!-- Left clinical slate-navy trouser leg with circular hip cap at (238, 386), r=21px -->
    <path d="
      M 238,365
      C 250,365 259,374 259,386
      C 259,394 253,402 251,412
      L 249,428
      L 220,428
      C 218,410 218,396 218,386
      C 218,374 226,365 238,365 Z"
      fill="url(#medPantsGrad)"/>
    <path d="
      M 222,369
      C 218,376 218,398 220,428
      L 249,428
      C 251,412 253,399 257,390"
      fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 234,378 L 233,421" stroke="#6B82A1" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
  </g>
"""

OUTFIT_03_LEG_R = f"""
  <g id="outfit-03-leg-r">
    <!-- Right clinical white-mint sneaker -->
    <path d="
      M 264,426
      L 292,426
      C 295,432 300,440 298,445
      C 293,448 267,448 264,445
      C 262,440 262,432 264,426 Z"
      fill="url(#medShoeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 264,442 Q 281,445 298,442 L 297,446 C 292,448 269,448 265,446 Z"
      fill="#7AD6C4" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M 265,436 Q 280,439 296,436" fill="none" stroke="#9EE3D5" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="274" y1="431" x2="285" y2="431" stroke="#62BFA9" stroke-width="2" stroke-linecap="round"/>
    <line x1="275" y1="435" x2="286" y2="435" stroke="#62BFA9" stroke-width="2" stroke-linecap="round"/>

    <!-- Right clinical slate-navy trouser leg with circular hip cap at (274, 386), r=21px -->
    <path d="
      M 274,365
      C 286,365 294,374 294,386
      C 294,396 294,410 292,428
      L 264,428
      L 262,412
      C 260,402 253,394 253,386
      C 253,374 262,365 274,365 Z"
      fill="url(#medPantsGrad)"/>
    <path d="
      M 257,390
      C 260,399 262,412 264,428
      L 292,428
      C 294,398 294,376 290,369"
      fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 279,378 L 280,421" stroke="#6B82A1" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
  </g>
"""


# --- OUTFIT 04: NU Street Hoodie ---
OUTFIT_04_TORSO = f"""
  <g id="outfit-04-torso">
    <!-- Seamless charcoal jogger waistband bridge tucked behind hoodie waistband (covers rig_base_torso 100%) -->
    <path d="
      M 220,368
      L 292,368
      L 292,381
      C 290,385 275,387 256,387
      C 237,387 222,385 220,381 Z"
      fill="url(#joggerGrad)"/>

    <!-- Cozy Oversized NU Orange Hoodie Body -->
    <path d="
      M 239,297
      L 273,297
      C 285,301 294,307 296,319
      L 298,373
      Q 257,382 214,373
      L 216,319
      C 218,307 227,301 239,297 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- Cream colorblock upper chest band -->
    <path d="
      M 216,321
      Q 257,327 296,321
      L 297,347
      Q 257,353 215,347 Z"
      fill="url(#hoodieCreamGrad)" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- Ribbed cream bottom hoodie waistband -->
    <path d="
      M 215,371
      Q 257,379 297,371
      L 296,380
      Q 257,388 216,380 Z"
      fill="url(#hoodieCreamGrad)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <line x1="234" y1="376" x2="234" y2="382" stroke="#D7C3AE" stroke-width="1.6"/>
    <line x1="257" y1="378" x2="257" y2="384" stroke="#D7C3AE" stroke-width="1.6"/>
    <line x1="280" y1="376" x2="280" y2="382" stroke="#D7C3AE" stroke-width="1.6"/>

    <!-- Front kangaroo pouch pocket -->
    <path d="
      M 232,352
      Q 257,356 282,352
      L 287,372
      Q 257,377 227,372 Z"
      fill="#DF6812" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 234,354 L 229,370" stroke="#FFE4C4" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>
    <path d="M 280,354 L 285,370" stroke="#FFE4C4" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>

    <!-- Vector varsity "NU" logo -->
    <g id="nu-varsity-logo" transform="translate(256, 338.5)">
      <path d="M -14,6.5 L -14,-6.5 L -10,-6.5 L -4,1.8 L -4,-6.5 L 0,-6.5 L 0,6.5 L -4,6.5 L -10,-1.8 L -10,6.5 Z"
        fill="#F58220" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M 4,-6.5 L 8,-6.5 L 8,1.3 C 8,3.3 9.5,4.1 11,4.1 C 12.5,4.1 14,3.3 14,1.3 L 14,-6.5 L 18,-6.5 L 18,1.6 C 18,5.4 15,7.2 11,7.2 C 7,7.2 4,5.4 4,1.6 Z"
        fill="#F58220" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>
    </g>

    <!-- Plush bunched hood collar -->
    <path d="
      M 234,297
      C 228,303 230,313 242,315
      Q 257,319 272,315
      C 284,313 286,303 280,297
      C 271,304 243,304 234,297 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 241,304 Q 257,311 273,304" fill="none" stroke="#C4510A" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Cream drawstrings with golden aglets -->
    <path d="M 247,312 C 245,317 244,321 245,324" fill="none" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M 247,312 C 245,317 244,321 245,324" fill="none" stroke="#FFFBF2" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="245" cy="324.8" r="1.9" fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1"/>
    <path d="M 268,312 C 270,317 271,321 270,324" fill="none" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M 268,312 C 270,317 271,321 270,324" fill="none" stroke="#FFFBF2" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="270" cy="324.8" r="1.9" fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1"/>
  </g>
"""

OUTFIT_04_ARM_L = f"""
  <g id="outfit-04-arm-l">
    <path d="
      M 224,296.5
      C 232,296.5 236,303 235,311
      C 234,319 229,333 223,354
      Q 208,359 194,353
      C 195,332 202,314 212,303
      C 216,298.5 220,296.5 224,296.5 Z"
      fill="url(#hoodieCreamGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 194,346 Q 208,352 222,347 L 222,355 Q 208,360 194,354 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M 210,312 Q 203,328 202,344" fill="none" stroke="#F58220" stroke-width="2.8" stroke-linecap="round" opacity="0.75"/>
  </g>
"""

OUTFIT_04_ARM_R = f"""
  <g id="outfit-04-arm-r">
    <path d="
      M 288,296.5
      C 292,296.5 296,298.5 300,303
      C 309,314 315,332 316,353
      Q 303,359 288,354
      C 283,333 279,319 277,311
      C 276,303 280,296.5 288,296.5 Z"
      fill="url(#hoodieCreamGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,347 Q 303,352 316,346 L 316,354 Q 303,360 289,355 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M 302,312 Q 308,328 309,344" fill="none" stroke="#F58220" stroke-width="2.8" stroke-linecap="round" opacity="0.75"/>
  </g>
"""

OUTFIT_04_LEG_L = f"""
  <g id="outfit-04-leg-l">
    <!-- Left chunky street sneaker -->
    <path d="
      M 221,426
      L 249,426
      C 252,432 253,440 251,445
      C 247,448 222,448 217,445
      C 215,440 218,432 221,426 Z"
      fill="url(#streetShoeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 221,426 L 249,426 L 249,431 L 220,431 Z" fill="#3E4354" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 220,437 Q 234,440 248,435" fill="none" stroke="#F58220" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 217,442 Q 234,445 251,442 L 250,446 C 245,448 223,448 218,446 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- Left charcoal jogger leg with circular hip cap at (238, 386), r=21px -->
    <path d="
      M 238,365
      C 250,365 259,374 259,386
      C 259,394 253,402 251,412
      L 249,427
      L 219,427
      C 216,408 216,396 217,386
      C 217,374 226,365 238,365 Z"
      fill="url(#joggerGrad)"/>
    <path d="
      M 221,369
      C 217,376 216,398 219,427
      L 249,427
      C 251,412 253,399 257,392"
      fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 222,378 Q 220,400 222,421" fill="none" stroke="#F5E8D8" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
    <rect x="219" y="420" width="31" height="8.5" rx="3" fill="#2E3240" stroke="{INK}" stroke-width="2.3"/>
  </g>
"""

OUTFIT_04_LEG_R = f"""
  <g id="outfit-04-leg-r">
    <!-- Right chunky street sneaker -->
    <path d="
      M 264,426
      L 292,426
      C 295,432 300,440 298,445
      C 293,448 267,448 264,445
      C 262,440 262,432 264,426 Z"
      fill="url(#streetShoeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 264,426 L 292,426 L 293,431 L 264,431 Z" fill="#3E4354" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 266,435 Q 280,440 295,437" fill="none" stroke="#F58220" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 264,442 Q 281,445 298,442 L 297,446 C 292,448 269,448 265,446 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- Right charcoal jogger leg with circular hip cap at (274, 386), r=21px -->
    <path d="
      M 274,365
      C 286,365 295,374 295,386
      C 296,396 296,408 293,427
      L 263,427
      L 261,412
      C 259,402 253,394 253,386
      C 253,374 262,365 274,365 Z"
      fill="url(#joggerGrad)"/>
    <path d="
      M 257,392
      C 260,399 262,412 263,427
      L 293,427
      C 296,398 295,376 291,369"
      fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 290,378 Q 292,400 290,421" fill="none" stroke="#F5E8D8" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
    <rect x="262" y="420" width="31" height="8.5" rx="3" fill="#2E3240" stroke="{INK}" stroke-width="2.3"/>
  </g>
"""


# --- OUTFIT 05: Tha Pho Cafe Casual ---
OUTFIT_05_TORSO = f"""
  <g id="outfit-05-torso">
    <!-- High-waisted warm latte-beige A-line skirt -->
    <path d="
      M 222,355
      Q 257,361 290,355
      L 304,401
      C 292,409 276,412 257,412
      C 238,412 221,409 209,401 Z"
      fill="url(#latteSkirtGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 237,364 L 228,406" stroke="#9B724E" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    <path d="M 258,365 L 259,409" stroke="#9B724E" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    <path d="M 278,364 L 286,406" stroke="#9B724E" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    <path d="M 244,368 L 240,404" stroke="#F5DFC6" stroke-width="2.4" stroke-linecap="round" opacity="0.48"/>
    <path d="M 268,368 L 273,404" stroke="#F5DFC6" stroke-width="2.4" stroke-linecap="round" opacity="0.48"/>
    <path d="M 222,353 Q 257,359 290,353 L 291,362 Q 257,368 221,362 Z"
      fill="#B88E68" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <circle cx="259" cy="360" r="3.2" fill="#7D4C2D" stroke="{INK}" stroke-width="1.4"/>

    <!-- Soft cream inner cafe blouse -->
    <path d="
      M 238,298
      Q 257,306 274,298
      L 276,363
      Q 257,368 236,363 Z"
      fill="#FFFBF2" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M 244,303 Q 250,308 257,306 Q 264,308 270,303"
      fill="none" stroke="#DECBB4" stroke-width="2" stroke-linecap="round"/>

    <!-- Pastel matcha cardigan front panels -->
    <path d="
      M 241,298
      L 228,302
      C 220,305 217,312 216,322
      L 215,367
      Q 234,372 251,369
      L 251,324 L 241,298 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="
      M 271,298
      L 284,302
      C 292,305 295,312 296,322
      L 297,367
      Q 280,372 265,369
      L 265,324 L 271,298 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- Cream knit trim -->
    <path d="M 241,300 L 250,325 L 250,367" fill="none" stroke="#FFF8EC" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M 271,300 L 266,325 L 266,367" fill="none" stroke="#FFF8EC" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M 217,365 Q 234,369 250,367" fill="none" stroke="#FFF8EC" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 266,367 Q 281,369 295,365" fill="none" stroke="#FFF8EC" stroke-width="3.2" stroke-linecap="round"/>

    <!-- Pockets & wooden cardigan buttons -->
    <rect x="221" y="344" width="16" height="14" rx="3" fill="#82B574" stroke="{INK}" stroke-width="1.8"/>
    <rect x="276" y="344" width="16" height="14" rx="3" fill="#82B574" stroke="{INK}" stroke-width="1.8"/>
    <circle cx="249" cy="336" r="2.5" fill="#9A623C" stroke="{INK}" stroke-width="1.3"/>
    <circle cx="249" cy="351" r="2.5" fill="#9A623C" stroke="{INK}" stroke-width="1.3"/>

    <!-- Tha Pho canvas crossbody tote bag -->
    <path d="M 232,301 C 251,322 273,347 297,372"
      fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M 232,301 C 251,322 273,347 297,372"
      fill="none" stroke="#F8ECDC" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M 233,302 C 251,322 273,347 296,371"
      fill="none" stroke="#D9C3A8" stroke-width="1.2" stroke-dasharray="3 3" stroke-linecap="round"/>

    <g transform="translate(304, 386) rotate(-7)">
      <path d="M -14,-16 L 14,-16 L 17,15 C 17,19 13,21 0,21 C -13,21 -17,19 -17,15 Z"
        fill="url(#toteCanvasGrad)" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="-13" y1="-11" x2="13" y2="-11" stroke="#D8C2A8" stroke-width="1.5" stroke-dasharray="2.5 2"/>
      <circle cx="0" cy="4" r="7" fill="#E8F2E2" stroke="#85B378" stroke-width="1.2"/>
      <path d="M -3,7 C -4,2 0,-1 4,1 C 3,5 0,7 -3,7 Z" fill="#75A668" stroke="{INK}" stroke-width="1"/>
      <circle cx="4.5" cy="-1.5" r="1.4" fill="#F58220"/>
    </g>
  </g>
"""

OUTFIT_05_ARM_L = f"""
  <g id="outfit-05-arm-l">
    <path d="
      M 224,297
      C 232,297 236,303 235,311
      C 234,319 229,333 223,353
      Q 208,358 195,352
      C 196,331 203,314 212,304
      C 216,299 220,297 224,297 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 195,346 Q 208,351 222,347 L 222,354 Q 208,359 195,353 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>
  </g>
"""

OUTFIT_05_ARM_R = f"""
  <g id="outfit-05-arm-r">
    <path d="
      M 288,297
      C 292,297 296,299 300,304
      C 308,314 314,331 315,352
      Q 303,358 288,353
      C 283,333 279,319 277,311
      C 276,303 280,297 288,297 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,347 Q 302,351 315,346 L 315,353 Q 302,359 289,354 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>
  </g>
"""

OUTFIT_05_LEG_L = f"""
  <g id="outfit-05-leg-l">
    <!-- Left cream knit ribbed sock -->
    <path d="M 223,413 Q 236,417 249,413 L 249,436 L 223,436 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 224,418 Q 236,421 248,418" fill="none" stroke="#E5D5BC" stroke-width="1.8"/>

    <!-- Left caramel cafe loafer -->
    <path d="
      M 221,430
      C 219,435 218,441 220,445
      C 223,448 247,448 251,445
      C 254,441 251,434 248,430
      C 242,434 228,434 221,430 Z"
      fill="url(#loaferCaramelGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 224,435 Q 236,438 247,435" fill="none" stroke="#F7E3CA" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="235" cy="442" rx="6" ry="2" fill="#FFF3E0" opacity="0.28"/>
  </g>
"""

OUTFIT_05_LEG_R = f"""
  <g id="outfit-05-leg-r">
    <!-- Right cream knit ribbed sock -->
    <path d="M 264,413 Q 277,417 290,413 L 290,436 L 264,436 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 265,418 Q 277,421 289,418" fill="none" stroke="#E5D5BC" stroke-width="1.8"/>

    <!-- Right caramel cafe loafer -->
    <path d="
      M 265,430
      C 263,434 262,443 266,446
      C 270,448 294,448 297,444
      C 299,440 295,434 291,430
      C 284,434 271,434 265,430 Z"
      fill="url(#loaferCaramelGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 267,435 Q 279,438 290,435" fill="none" stroke="#F7E3CA" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="282" cy="442" rx="6" ry="2" fill="#FFF3E0" opacity="0.28"/>
  </g>
"""


# All 34 rig parts
ALL_RIG_FILES = {
    # Base body (6)
    "rig_base_head.png": RIG_BASE_HEAD,
    "rig_base_torso.png": RIG_BASE_TORSO,
    "rig_base_arm_l.png": RIG_BASE_ARM_L,
    "rig_base_arm_r.png": RIG_BASE_ARM_R,
    "rig_base_leg_l.png": RIG_BASE_LEG_L,
    "rig_base_leg_r.png": RIG_BASE_LEG_R,
    # Blink faces (3)
    "face_01_happy__blink.png": FACE_01_HAPPY_BLINK,
    "face_02_wink__blink.png": FACE_02_WINK_BLINK,
    "face_03_focused__blink.png": FACE_03_FOCUSED_BLINK,
    # Outfit 01 (5)
    "outfit_01_nu_uniform__torso.png": OUTFIT_01_TORSO,
    "outfit_01_nu_uniform__arm_l.png": OUTFIT_01_ARM_L,
    "outfit_01_nu_uniform__arm_r.png": OUTFIT_01_ARM_R,
    "outfit_01_nu_uniform__leg_l.png": OUTFIT_01_LEG_L,
    "outfit_01_nu_uniform__leg_r.png": OUTFIT_01_LEG_R,
    # Outfit 02 (5)
    "outfit_02_eng_workshop__torso.png": OUTFIT_02_TORSO,
    "outfit_02_eng_workshop__arm_l.png": OUTFIT_02_ARM_L,
    "outfit_02_eng_workshop__arm_r.png": OUTFIT_02_ARM_R,
    "outfit_02_eng_workshop__leg_l.png": OUTFIT_02_LEG_L,
    "outfit_02_eng_workshop__leg_r.png": OUTFIT_02_LEG_R,
    # Outfit 03 (5)
    "outfit_03_med_coat__torso.png": OUTFIT_03_TORSO,
    "outfit_03_med_coat__arm_l.png": OUTFIT_03_ARM_L,
    "outfit_03_med_coat__arm_r.png": OUTFIT_03_ARM_R,
    "outfit_03_med_coat__leg_l.png": OUTFIT_03_LEG_L,
    "outfit_03_med_coat__leg_r.png": OUTFIT_03_LEG_R,
    # Outfit 04 (5)
    "outfit_04_nu_hoodie__torso.png": OUTFIT_04_TORSO,
    "outfit_04_nu_hoodie__arm_l.png": OUTFIT_04_ARM_L,
    "outfit_04_nu_hoodie__arm_r.png": OUTFIT_04_ARM_R,
    "outfit_04_nu_hoodie__leg_l.png": OUTFIT_04_LEG_L,
    "outfit_04_nu_hoodie__leg_r.png": OUTFIT_04_LEG_R,
    # Outfit 05 (5)
    "outfit_05_cafe_casual__torso.png": OUTFIT_05_TORSO,
    "outfit_05_cafe_casual__arm_l.png": OUTFIT_05_ARM_L,
    "outfit_05_cafe_casual__arm_r.png": OUTFIT_05_ARM_R,
    "outfit_05_cafe_casual__leg_l.png": OUTFIT_05_LEG_L,
    "outfit_05_cafe_casual__leg_r.png": OUTFIT_05_LEG_R,
}

OUTFIT_IDS = [
    "outfit_01_nu_uniform",
    "outfit_02_eng_workshop",
    "outfit_03_med_coat",
    "outfit_04_nu_hoodie",
    "outfit_05_cafe_casual",
]


def render_svg_to_png(svg_path: Path, png_path: Path):
    cmd = [
        "rsvg-convert",
        "-w", str(W),
        "-h", str(H),
        "--keep-aspect-ratio",
        "-f", "png",
        "-o", str(png_path),
        str(svg_path),
    ]
    subprocess.run(cmd, check=True)
    img = Image.open(png_path).convert("RGBA")
    assert img.size == (W, H), f"{png_path} size mismatch: {img.size}"
    img.save(png_path, "PNG", optimize=True)


# ===========================================================================
# 2D AFFINE BONE ENGINE (for accurate preview_rig_poses.png rendering)
# ===========================================================================

def mat_mul(m1, m2):
    a1, b1, c1, d1, e1, f1 = m1
    a2, b2, c2, d2, e2, f2 = m2
    return (
        a1 * a2 + b1 * d2,
        a1 * b2 + b1 * e2,
        a1 * c2 + b1 * f2 + c1,
        d1 * a2 + e1 * d2,
        d1 * b2 + e1 * e2,
        d1 * c2 + e1 * f2 + f1,
    )


def mat_inv(m):
    a, b, c, d, e, f = m
    det = a * e - b * d
    inv_det = 1.0 / det
    ia = e * inv_det
    ib = -b * inv_det
    id_ = -d * inv_det
    ie = a * inv_det
    ic = -(ia * c + ib * f)
    if_ = -(id_ * c + ie * f)
    return (ia, ib, ic, id_, ie, if_)


def local_bone_matrix(bx, by, deg=0.0, dx=0.0, dy=0.0, sx=1.0, sy=1.0):
    rad = math.radians(deg)
    cos_a = math.cos(rad)
    sin_a = math.sin(rad)
    # T(bx+dx, by+dy) * R(rad) * S(sx, sy) * T(-bx, -by)
    t1 = (1.0, 0.0, bx + dx, 0.0, 1.0, by + dy)
    r = (cos_a, -sin_a, 0.0, sin_a, cos_a, 0.0)
    s = (sx, 0.0, 0.0, 0.0, sy, 0.0)
    t0 = (1.0, 0.0, -bx, 0.0, 1.0, -by)
    return mat_mul(mat_mul(mat_mul(t1, r), s), t0)


def compute_world_matrices(pose):
    world = {}

    def get_world(name):
        if name in world:
            return world[name]
        b = BONES[name]
        p_cfg = pose.get(name, {})
        lm = local_bone_matrix(
            b["x"],
            b["y"],
            deg=p_cfg.get("rot", 0.0),
            dx=p_cfg.get("dx", 0.0),
            dy=p_cfg.get("dy", 0.0),
            sx=p_cfg.get("sx", 1.0),
            sy=p_cfg.get("sy", 1.0),
        )
        if b["parent"] is None:
            wm = lm
        else:
            wm = mat_mul(get_world(b["parent"]), lm)
        world[name] = wm
        return wm

    for bname in BONES:
        get_world(bname)
    return world


def warp_rgba_premultiplied(img: Image.Image, world_mat) -> Image.Image:
    # Fast path for identity
    a, b, c, d, e, f = world_mat
    if (
        abs(a - 1.0) < 1e-6
        and abs(b) < 1e-6
        and abs(c) < 1e-6
        and abs(d) < 1e-6
        and abs(e - 1.0) < 1e-6
        and abs(f) < 1e-6
    ):
        return img

    inv = mat_inv(world_mat)
    # Premultiply alpha to avoid any interpolation fringe halo
    r, g, b_ch, alpha = img.split()
    r_p = Image.composite(r, Image.new("L", img.size, 0), alpha)
    g_p = Image.composite(g, Image.new("L", img.size, 0), alpha)
    b_p = Image.composite(b_ch, Image.new("L", img.size, 0), alpha)

    # Exact premultiplication via point lookup for semi-transparent pixels
    px = img.load()
    pm = Image.new("RGBA", img.size, (0, 0, 0, 0))
    pm_px = pm.load()
    bbox = img.getbbox()
    if bbox is None:
        return pm
    x0, y0, x1, y1 = bbox
    for y in range(y0, y1):
        for x in range(x0, x1):
            rr, gg, bb, aa = px[x, y]
            if aa == 0:
                continue
            if aa == 255:
                pm_px[x, y] = (rr, gg, bb, 255)
            else:
                pm_px[x, y] = (
                    (rr * aa + 127) // 255,
                    (gg * aa + 127) // 255,
                    (bb * aa + 127) // 255,
                    aa,
                )

    warped = pm.transform((W, H), Image.AFFINE, inv, resample=Image.BICUBIC)
    # Unpremultiply
    wpx = warped.load()
    wbbox = warped.getbbox()
    if wbbox is not None:
        wx0, wy0, wx1, wy1 = wbbox
        for y in range(wy0, wy1):
            for x in range(wx0, wx1):
                rr, gg, bb, aa = wpx[x, y]
                if 0 < aa < 255:
                    wpx[x, y] = (
                        min(255, (rr * 255 + aa // 2) // aa),
                        min(255, (gg * 255 + aa // 2) // aa),
                        min(255, (bb * 255 + aa // 2) // aa),
                        aa,
                    )
    return warped


_IMG_CACHE = {}


def load_asset(filename: str) -> Image.Image:
    if filename in _IMG_CACHE:
        return _IMG_CACHE[filename]
    for folder in (OUT_DIR, V2_DIR, V1_DIR):
        p = folder / filename
        if p.exists():
            im = Image.open(p).convert("RGBA")
            _IMG_CACHE[filename] = im
            return im
    raise FileNotFoundError(f"Asset not found: {filename}")


def render_rig_pose(preset_cfg, pose, blink=False) -> Image.Image:
    """
    Renders a posed avatar following the EXACT draw order locked with @Dev:
      shadow -> hair_back -> leg_l -> leg_r -> arm_l -> arm_r -> torso ->
      hand_acc -> head -> face -> hair_front -> head_acc
    """
    world = compute_world_matrices(pose)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    outfit_id = preset_cfg["outfit"]
    face_id = preset_cfg["face"]
    face_file = f"{face_id}__blink.png" if blink else f"{face_id}.png"

    def stamp(filename, bone_name):
        part = load_asset(filename)
        warped = warp_rgba_premultiplied(part, world[bone_name])
        return Image.alpha_composite(canvas, warped)

    # 1. Shadow (ground stays anchored; subtly shrinks on jump)
    shadow_pose = pose.get("shadow_scale", 1.0)
    shadow_mat = local_bone_matrix(ANCHOR_X, ANCHOR_Y, sx=shadow_pose, sy=shadow_pose)
    canvas = Image.alpha_composite(
        canvas, warp_rgba_premultiplied(load_asset("shadow.png"), shadow_mat)
    )
    # 2. hair_back
    canvas = stamp(f"{preset_cfg['hair_back']}.png", "hair_back")
    # 3. leg_l (base + outfit)
    canvas = stamp("rig_base_leg_l.png", "leg_l")
    canvas = stamp(f"{outfit_id}__leg_l.png", "leg_l")
    # 4. leg_r (base + outfit)
    canvas = stamp("rig_base_leg_r.png", "leg_r")
    canvas = stamp(f"{outfit_id}__leg_r.png", "leg_r")
    # 5. arm_l (base + outfit)
    canvas = stamp("rig_base_arm_l.png", "arm_l")
    canvas = stamp(f"{outfit_id}__arm_l.png", "arm_l")
    # 6. arm_r (base + outfit)
    canvas = stamp("rig_base_arm_r.png", "arm_r")
    canvas = stamp(f"{outfit_id}__arm_r.png", "arm_r")
    # 7. torso (base + outfit)
    canvas = stamp("rig_base_torso.png", "torso")
    canvas = stamp(f"{outfit_id}__torso.png", "torso")
    # 8. hand_acc (arm_l)
    for acc in preset_cfg.get("hand_acc", []):
        canvas = stamp(f"{acc}.png", "arm_l")
    # 9. head
    canvas = stamp("rig_base_head.png", "head")
    # 10. face
    canvas = stamp(face_file, "head")
    # 11. hair_front
    canvas = stamp(f"{preset_cfg['hair_front']}.png", "hair_front")
    # 12. head_acc
    for acc in preset_cfg.get("head_acc", []):
        canvas = stamp(f"{acc}.png", "head")

    return canvas


def build_preview_poses():
    presets = [
        {
            "label": "P1: NU Uniform",
            "outfit": "outfit_01_nu_uniform",
            "hair_back": "hair_back_01",
            "hair_front": "hair_front_01",
            "face": "face_01_happy",
            "head_acc": ["acc_01_nu_cap_or_cat"],
            "hand_acc": [],
        },
        {
            "label": "P2: Eng Workshop",
            "outfit": "outfit_02_eng_workshop",
            "hair_back": "hair_back_01",
            "hair_front": "hair_front_01",
            "face": "face_01_happy",
            "head_acc": [],
            "hand_acc": [],
        },
        {
            "label": "P3: Med Coat",
            "outfit": "outfit_03_med_coat",
            "hair_back": "hair_back_02_bob",
            "hair_front": "hair_front_02_bob",
            "face": "face_03_focused",
            "head_acc": ["acc_02_glasses"],
            "hand_acc": [],
        },
        {
            "label": "P4: NU Hoodie",
            "outfit": "outfit_04_nu_hoodie",
            "hair_back": "hair_back_03_short",
            "hair_front": "hair_front_03_short",
            "face": "face_02_wink",
            "head_acc": ["acc_03_headphones"],
            "hand_acc": [],
        },
        {
            "label": "P5: Cafe + Tea",
            "outfit": "outfit_05_cafe_casual",
            "hair_back": "hair_back_04_ponytail",
            "hair_front": "hair_front_04_ponytail",
            "face": "face_01_happy",
            "head_acc": [],
            "hand_acc": ["acc_04_thai_tea_cup"],
        },
    ]

    poses = [
        ("Idle (Open)", False, {}),
        (
            "Idle (Blink)",
            True,
            {
                "pelvis": {"dy": 2.0},
                "head": {"rot": 2.0},
                "hair_back": {"rot": -1.5},
            },
        ),
        (
            "Walk L (+22/-22)",
            False,
            {
                "pelvis": {"dy": -5.0},
                "torso": {"rot": -2.5},
                "leg_l": {"rot": 22.0},
                "leg_r": {"rot": -22.0},
                "arm_l": {"rot": -22.0},
                "arm_r": {"rot": 22.0},
                "head": {"rot": 3.0},
                "hair_back": {"rot": 5.0},
                "hair_front": {"rot": 2.5},
            },
        ),
        (
            "Walk R (-22/+22)",
            False,
            {
                "pelvis": {"dy": -5.0},
                "torso": {"rot": 2.5},
                "leg_l": {"rot": -22.0},
                "leg_r": {"rot": 22.0},
                "arm_l": {"rot": 22.0},
                "arm_r": {"rot": -22.0},
                "head": {"rot": -3.0},
                "hair_back": {"rot": -5.0},
                "hair_front": {"rot": -2.5},
            },
        ),
        (
            "Wave (-120 deg)",
            False,
            {
                "pelvis": {"dy": -2.0},
                "torso": {"rot": -3.5},
                "arm_l": {"rot": 10.0},
                "arm_r": {"rot": -120.0},
                "head": {"rot": 6.0},
                "hair_back": {"rot": 4.0},
            },
        ),
        (
            "Jump",
            False,
            {
                "pelvis": {"dy": -24.0},
                "torso": {"rot": -2.0},
                "leg_l": {"rot": 18.0},
                "leg_r": {"rot": -18.0},
                "arm_l": {"rot": 38.0},
                "arm_r": {"rot": -38.0},
                "head": {"rot": -4.0},
                "hair_back": {"rot": 7.0},
                "hair_front": {"rot": 3.5},
                "shadow_scale": 0.72,
            },
        ),
    ]

    TILE = 256
    COLS = len(poses)  # 6
    GRID_W = TILE * COLS  # 1536
    HEADER_H = 40
    ROW_TITLE_H = 26

    # 5 outfit rows (light cream) + 1 dark #141B29 strip (all 5 outfits in extreme poses + bones overlay)
    total_h = (
        HEADER_H
        + len(presets) * (ROW_TITLE_H + TILE)
        + ROW_TITLE_H + TILE
        + 12
    )

    sheet = Image.new("RGBA", (GRID_W, total_h), (24, 30, 44, 255))
    draw = ImageDraw.Draw(sheet)

    draw.rectangle([0, 0, GRID_W, HEADER_H], fill=(38, 46, 66, 255))
    draw.text(
        (16, 12),
        "NU CONNECT 2D Skeletal Rig v1.0.0 — 5 Outfits x 6 Poses (Idle, Blink, Walk L/R, Wave -120, Jump) + Dark #141B29 Halo & Joint Strip",
        fill=(255, 244, 232, 255),
    )

    y_cursor = HEADER_H

    def make_tile(comp_512: Image.Image, bg_rgba, title: str, show_bones=False):
        tile = Image.new("RGBA", (TILE, TILE), bg_rgba)
        resized = comp_512.resize((TILE, TILE), Image.LANCZOS)
        tile = Image.alpha_composite(tile, resized)
        td = ImageDraw.Draw(tile)
        if show_bones:
            scale = TILE / W
            for bname, binfo in BONES.items():
                bx, by = binfo["x"] * scale, binfo["y"] * scale
                if binfo["parent"] is not None:
                    pb = BONES[binfo["parent"]]
                    px_, py_ = pb["x"] * scale, pb["y"] * scale
                    td.line([(px_, py_), (bx, by)], fill=(255, 195, 70, 210), width=2)
                td.ellipse([bx - 3, by - 3, bx + 3, by + 3], fill=(255, 90, 90, 240), outline=(255, 255, 255, 240))
        border_col = (212, 200, 190, 255) if bg_rgba[0] > 100 else (56, 68, 92, 255)
        txt_col = (77, 47, 42, 255) if bg_rgba[0] > 100 else (240, 244, 252, 255)
        td.rectangle([0, 0, TILE - 1, TILE - 1], outline=border_col, width=1)
        td.text((8, 6), title, fill=txt_col)
        return tile

    for p_idx, preset in enumerate(presets):
        draw.rectangle([0, y_cursor, GRID_W, y_cursor + ROW_TITLE_H], fill=(246, 238, 228, 255))
        draw.text(
            (14, y_cursor + 6),
            f"{preset['label']}  ({preset['outfit']} | {preset['face']} | {preset['hair_front']})",
            fill=(77, 47, 42, 255),
        )
        y_cursor += ROW_TITLE_H

        for c_idx, (pose_name, blink_flag, pose_dict) in enumerate(poses):
            comp = render_rig_pose(preset, pose_dict, blink=blink_flag)
            tile = make_tile(comp, (255, 249, 240, 255), pose_name, show_bones=False)
            sheet.paste(tile, (c_idx * TILE, y_cursor))
        y_cursor += TILE

    # Final Row: Dark #141B29 Halo & Joint Integrity Verification Strip (6 tiles)
    draw.rectangle([0, y_cursor, GRID_W, y_cursor + ROW_TITLE_H], fill=(16, 22, 34, 255))
    draw.text(
        (14, y_cursor + 6),
        "DARK #141B29 HALO & JOINT CHECK: Rest Bones Overlay + Extreme Walk/Wave/Jump across all 5 Outfits (ZERO white halo, ZERO joint tear)",
        fill=(255, 210, 150, 255),
    )
    y_cursor += ROW_TITLE_H

    dark_cases = [
        ("Bones Overlay (P1)", presets[0], poses[0][2], False, True),
        ("P1 Uniform Wave", presets[0], poses[4][2], False, False),
        ("P2 Workshop Walk L", presets[1], poses[2][2], False, False),
        ("P3 Med Blink+Walk R", presets[2], poses[3][2], True, False),
        ("P4 Hoodie Wave+Blink", presets[3], poses[4][2], True, False),
        ("P5 Cafe+Tea Jump", presets[4], poses[5][2], False, False),
    ]
    for c_idx, (title, preset, pose_dict, blink_flag, show_bones) in enumerate(dark_cases):
        comp = render_rig_pose(preset, pose_dict, blink=blink_flag)
        tile = make_tile(comp, (20, 27, 41, 255), title, show_bones=show_bones)
        sheet.paste(tile, (c_idx * TILE, y_cursor))

    out_path = OUT_DIR / "preview_rig_poses.png"
    sheet.save(out_path, "PNG", optimize=True)
    return out_path


def write_manifest():
    manifest = {
        "version": "1.0.0",
        "canvas": {"width": W, "height": H},
        "anchor": {"x": ANCHOR_X, "y": ANCHOR_Y},
        "bones": BONES,
        "baseParts": {
            "head": "rig_base_head.png",
            "torso": "rig_base_torso.png",
            "arm_l": "rig_base_arm_l.png",
            "arm_r": "rig_base_arm_r.png",
            "leg_l": "rig_base_leg_l.png",
            "leg_r": "rig_base_leg_r.png",
        },
        "blinkFaces": {
            "face_01_happy": "face_01_happy__blink.png",
            "face_02_wink": "face_02_wink__blink.png",
            "face_03_focused": "face_03_focused__blink.png",
        },
        "outfitParts": {
            oid: {
                "torso": f"{oid}__torso.png",
                "arm_l": f"{oid}__arm_l.png",
                "arm_r": f"{oid}__arm_r.png",
                "leg_l": f"{oid}__leg_l.png",
                "leg_r": f"{oid}__leg_r.png",
            }
            for oid in OUTFIT_IDS
        },
        "accessoryBones": {
            "acc_01_nu_cap_or_cat": "head",
            "acc_02_glasses": "head",
            "acc_03_headphones": "head",
            "acc_04_thai_tea_cup": "arm_l",
        },
    }
    manifest_path = OUT_DIR / "rig-manifest.json"
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return manifest_path


def verify_all():
    print("=== RIG ASSET QA VERIFICATION (34 PNGs) ===")
    total_bytes = 0
    max_fringe = 0
    for fname in ALL_RIG_FILES:
        p = OUT_DIR / fname
        img = Image.open(p)
        alpha = img.getchannel("A")
        amin, amax = alpha.getextrema()
        bbox = img.getbbox()
        assert img.size == (W, H), f"Size mismatch {fname}: {img.size}"
        assert img.mode == "RGBA", f"Mode mismatch {fname}: {img.mode}"
        assert amin == 0 and amax > 0, f"Alpha invalid {fname}: {(amin, amax)}"
        for cx, cy in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
            assert img.getpixel((cx, cy))[3] == 0, f"Corner opaque in {fname}"

        clipped = 0
        for x in range(W):
            if img.getpixel((x, 0))[3] > 0 or img.getpixel((x, H - 1))[3] > 0:
                clipped += 1
        for y in range(H):
            if img.getpixel((0, y))[3] > 0 or img.getpixel((W - 1, y))[3] > 0:
                clipped += 1
        assert clipped == 0, f"Clipped border pixels in {fname}: {clipped}"

        # Bright-white fringe halo check on outer silhouette pixels
        px = img.load()
        bright_fringe = 0
        for y in range(1, H - 1):
            for x in range(1, W - 1):
                r, g, b, a = px[x, y]
                if 20 <= a <= 180 and r > 240 and g > 240 and b > 240:
                    if (
                        px[x - 1, y][3] == 0
                        or px[x + 1, y][3] == 0
                        or px[x, y - 1][3] == 0
                        or px[x, y + 1][3] == 0
                    ):
                        bright_fringe += 1
        max_fringe = max(max_fringe, bright_fringe)
        sz = p.stat().st_size
        total_bytes += sz
        print(
            f"OK {fname:36s} | {img.size} {img.mode} | bbox={str(bbox):22s} | "
            f"clipped={clipped} | bright_fringe={bright_fringe:2d} | {sz:6d} B"
        )

    print(f"Total 34 rig PNGs: {total_bytes:,} B ({total_bytes / 1024:.1f} KB) | max_bright_fringe={max_fringe}")

    # Verify bare foot coverage and torso undergarment coverage across all 5 outfits
    base_leg_l = Image.open(OUT_DIR / "rig_base_leg_l.png").convert("RGBA")
    base_leg_r = Image.open(OUT_DIR / "rig_base_leg_r.png").convert("RGBA")
    base_torso = Image.open(OUT_DIR / "rig_base_torso.png").convert("RGBA")
    for oid in OUTFIT_IDS:
        ol = Image.open(OUT_DIR / f"{oid}__leg_l.png").convert("RGBA")
        orr = Image.open(OUT_DIR / f"{oid}__leg_r.png").convert("RGBA")
        ot = Image.open(OUT_DIR / f"{oid}__torso.png").convert("RGBA")
        exp_l = sum(
            1
            for y in range(436, 450)
            for x in range(210, 260)
            if base_leg_l.getpixel((x, y))[3] > 128 and ol.getpixel((x, y))[3] < 128
        )
        exp_r = sum(
            1
            for y in range(436, 450)
            for x in range(255, 305)
            if base_leg_r.getpixel((x, y))[3] > 128 and orr.getpixel((x, y))[3] < 128
        )
        exp_t = sum(
            1
            for y in range(308, 390)
            for x in range(224, 288)
            if base_torso.getpixel((x, y))[3] > 128 and ot.getpixel((x, y))[3] < 128
        )
        print(f"COVERAGE ({oid:22s}): exposed_foot_l={exp_l} | exposed_foot_r={exp_r} | exposed_torso={exp_t}")
        assert exp_l == 0 and exp_r == 0, f"Exposed bare foot in {oid}: L={exp_l}, R={exp_r}"
        assert exp_t == 0, f"Exposed torso undergarment in {oid}: {exp_t}"


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SRC_DIR.mkdir(parents=True, exist_ok=True)

    assert len(ALL_RIG_FILES) == 34, f"Expected 34 rig PNGs, got {len(ALL_RIG_FILES)}"

    for fname, svg_inner in ALL_RIG_FILES.items():
        stem = fname[:-4]
        svg_path = SRC_DIR / f"{stem}.svg"
        png_path = OUT_DIR / fname
        svg_path.write_text(wrap_svg(svg_inner), encoding="utf-8")
        render_svg_to_png(svg_path, png_path)

    manifest_path = write_manifest()
    print(f"Saved manifest: {manifest_path} ({manifest_path.stat().st_size:,} B)")

    preview_path = build_preview_poses()
    print(f"Saved pose preview: {preview_path} ({preview_path.stat().st_size:,} B)")

    verify_all()


if __name__ == "__main__":
    main()
