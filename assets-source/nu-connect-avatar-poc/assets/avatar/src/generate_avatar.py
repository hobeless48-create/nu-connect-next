#!/usr/bin/env python3
"""
NU CONNECT — LINE PLAY-inspired Modular Chibi Avatar Generator (v2 Polish)
Generates 8 master SVG layers (512x512, anchor at 256, 448) in a lively 3/4
LINE PLAY Chibi pose, renders them to 512x512 RGBA transparent PNGs via
rsvg-convert, creates avatar-catalog.json, and composites
preview_composite_01.png & preview_composite_02.png.
"""

import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

SRC_DIR = Path(__file__).resolve().parent
OUT_DIR = SRC_DIR.parent

W, H = 512, 512
ANCHOR_X, ANCHOR_Y = 256, 448

# Warm LINE PLAY ink palette (rich dark cocoa, never harsh pure black)
INK = "#4D2F2A"
INK_SOFT = "#7C5248"
INK_HAIR = "#45261F"

SHARED_DEFS = """
  <defs>
    <!-- Soft ground shadow gradient -->
    <radialGradient id="shadowGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4A3654" stop-opacity="0.34"/>
      <stop offset="56%" stop-color="#5E4969" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#5E4969" stop-opacity="0"/>
    </radialGradient>

    <!-- Skin gradients (warm creamy peach) -->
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
    <radialGradient id="bodyBlushGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFA0B7" stop-opacity="0.36"/>
      <stop offset="100%" stop-color="#FFA0B7" stop-opacity="0"/>
    </radialGradient>

    <!-- Hair gradients (Warm Milk-Chocolate Chestnut with rosy-caramel warmth) -->
    <linearGradient id="hairMainGrad" x1="30%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#915C47"/>
      <stop offset="40%" stop-color="#724334"/>
      <stop offset="85%" stop-color="#583126"/>
      <stop offset="100%" stop-color="#4A271E"/>
    </linearGradient>
    <linearGradient id="hairBackGrad" x1="40%" y1="0%" x2="60%" y2="100%">
      <stop offset="0%" stop-color="#60362B"/>
      <stop offset="52%" stop-color="#704234"/>
      <stop offset="100%" stop-color="#4B2820"/>
    </linearGradient>
    <linearGradient id="hairBackLight" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#A66D55" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#704234" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="hairShineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFEDE0" stop-opacity="0.78"/>
      <stop offset="100%" stop-color="#E7AC8D" stop-opacity="0.16"/>
    </linearGradient>

    <!-- Eye iris gradient (Jewel-like Caramel-Cocoa LINE PLAY eyes) -->
    <linearGradient id="irisGrad" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stop-color="#311815"/>
      <stop offset="38%" stop-color="#613326"/>
      <stop offset="72%" stop-color="#BC6F44"/>
      <stop offset="100%" stop-color="#F7BF72"/>
    </linearGradient>
    <radialGradient id="irisLowerGlow" cx="50%" cy="76%" r="50%">
      <stop offset="0%" stop-color="#FFF0BC" stop-opacity="0.95"/>
      <stop offset="60%" stop-color="#F6B05E" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#F6B05E" stop-opacity="0"/>
    </radialGradient>

    <!-- Outfit 1: NU Student Uniform (warm pastel shadows, never cold grey) -->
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
    <linearGradient id="shoeDarkGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#533B3D"/>
      <stop offset="52%" stop-color="#332225"/>
      <stop offset="100%" stop-color="#201417"/>
    </linearGradient>

    <!-- Outfit 2: NU Engineering Workshop -->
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

    <!-- Accessory: NU Cat-Ear Headband -->
    <linearGradient id="catEarOuterGrad" x1="30%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#FFAC54"/>
      <stop offset="55%" stop-color="#F58220"/>
      <stop offset="100%" stop-color="#D25D10"/>
    </linearGradient>
    <linearGradient id="catEarInnerGrad" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stop-color="#FFF4EA"/>
      <stop offset="60%" stop-color="#FFD6BF"/>
      <stop offset="100%" stop-color="#F6A893"/>
    </linearGradient>

    <filter id="softBlur2" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.0"/>
    </filter>
    <filter id="softBlur4" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="4.0"/>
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


# ---------------------------------------------------------------------------
# LAYER 1: shadow.png (zIndex: 10)
# Centered strictly at anchor (256, 448)
# ---------------------------------------------------------------------------
LAYER_SHADOW = """
  <g id="layer-shadow">
    <ellipse cx="256" cy="448" rx="66" ry="16.5" fill="url(#shadowGrad)"/>
    <ellipse cx="256" cy="448" rx="43" ry="8.5" fill="#46324E" opacity="0.18" filter="url(#softBlur2)"/>
  </g>
"""

# ---------------------------------------------------------------------------
# LAYER 2: hair_back_01.png (zIndex: 20)
# Layered airy shoulder-length wavy back hair (gentle 3/4 flow, slightly more
# volume on viewer's left behind the closer shoulder).
# ---------------------------------------------------------------------------
LAYER_HAIR_BACK = f"""
  <g id="layer-hair-back">
    <!-- Main airy wavy silhouette -->
    <path d="
      M 177,178
      C 155,212 149,258 156,298
      C 160,318 156,336 167,348
      C 178,360 198,358 212,346
      C 216,356 232,362 252,362
      C 272,362 288,357 300,346
      C 312,358 332,358 344,346
      C 354,335 349,318 352,296
      C 357,258 352,210 331,176
      C 311,150 286,140 255,140
      C 224,140 196,152 177,178 Z"
      fill="url(#hairBackGrad)" stroke="{INK_HAIR}" stroke-width="3.2"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Outer wispy curl tips (cute LINE PLAY airy finish) -->
    <path d="M 164,316 C 166,336 179,348 197,346"
      fill="none" stroke="url(#hairBackLight)" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M 344,316 C 342,336 329,347 312,345"
      fill="none" stroke="url(#hairBackLight)" stroke-width="5" stroke-linecap="round"/>

    <!-- Soft warm inner curl strand accents -->
    <path d="M 171,286 C 170,312 176,333 190,342"
      fill="none" stroke="#9B6650" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>
    <path d="M 339,286 C 340,312 334,332 320,342"
      fill="none" stroke="#9B6650" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>

    <!-- Subtle neck/shoulder ambient occlusion behind body -->
    <ellipse cx="256" cy="316" rx="48" ry="38" fill="#321813" opacity="0.28" filter="url(#softBlur4)"/>
  </g>
"""

# ---------------------------------------------------------------------------
# LAYER 3: body_base.png (zIndex: 30)
# Lively 3/4 LINE PLAY Chibi pose (subtly angled toward viewer's right):
# - Left foot (x~234) planted neatly, right foot (x~279) slightly angled right
# - Both bare feet fit strictly inside BOTH outfit shoe footprints (bottom y=446)
# - Left arm slightly forward-in, right arm relaxed back-out
# ---------------------------------------------------------------------------
LAYER_BODY_BASE = f"""
  <g id="layer-body-base">
    <!-- === LEGS & FEET (3/4 standing stance, centered on anchor x=256, y=448) === -->
    <!-- Viewer's left leg (planted slightly back/left, toe gently angled right) -->
    <path d="
      M 227,374
      C 224,394 224,415 225,431
      C 225,438 223,442 226,445
      C 230,447 244,447 248,444
      C 250,441 247,433 247,424
      C 247,408 249,390 250,376 Z"
      fill="url(#skinLegGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Viewer's right leg (stepping gently forward/angled slightly right) -->
    <path d="
      M 263,376
      C 264,392 266,410 266,426
      C 266,435 266,442 270,445
      C 275,447 289,447 292,444
      C 295,441 290,437 289,430
      C 289,414 288,393 285,374 Z"
      fill="url(#skinLegGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Subtle cute knee blush -->
    <ellipse cx="237" cy="408" rx="6.5" ry="3.8" fill="url(#bodyBlushGrad)"/>
    <ellipse cx="277" cy="408" rx="6.5" ry="3.8" fill="url(#bodyBlushGrad)"/>

    <!-- === RIGHT ARM (viewer's right — slightly behind torso in 3/4 turn) === -->
    <path d="
      M 285,308
      C 299,315 308,332 311,349
      C 313,360 311,369 305,372
      C 299,375 293,370 291,361
      C 289,351 286,339 282,328 Z"
      fill="url(#skinBodyGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 297,361 C 294,363 294,367 298,369"
      fill="none" stroke="{INK}" stroke-width="1.9" stroke-linecap="round"/>

    <!-- === TORSO (delicate 3/4 Chibi body) === -->
    <path d="
      M 244,296
      L 268,296
      C 278,299 287,304 290,314
      C 292,332 293,356 291,376
      C 290,384 277,389 256,389
      C 235,389 222,384 221,376
      C 219,356 220,332 222,314
      C 225,304 234,299 244,296 Z"
      fill="url(#skinBodyGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round"/>

    <!-- Clean pastel base undergarments (strictly inside torso so outfits cover 100%) -->
    <path d="
      M 234,306
      L 242,306 L 244,320
      Q 257,325 270,320
      L 272,306 L 280,306
      L 284,322 C 287,340 288,356 287,366
      Q 257,372 226,366
      C 225,356 226,340 229,322 Z"
      fill="#FFF6F0" stroke="#D8B9B2" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="
      M 226,363
      Q 257,369 287,363
      L 288,379
      C 285,386 271,388 261,385
      L 256,380 L 251,385
      C 241,388 227,386 224,379 Z"
      fill="#FBE4E6" stroke="#D9A8B0" stroke-width="1.8" stroke-linejoin="round"/>

    <!-- === LEFT ARM (viewer's left — closer shoulder, cute soft curve forward) === -->
    <path d="
      M 225,307
      C 212,315 203,333 200,351
      C 198,362 201,372 208,374
      C 214,376 221,371 222,362
      C 224,352 226,340 230,329 Z"
      fill="url(#skinBodyGrad)" stroke="{INK}" stroke-width="3"
      stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 216,362 C 219,364 219,368 215,370"
      fill="none" stroke="{INK}" stroke-width="1.9" stroke-linecap="round"/>

    <!-- === NECK & CHIN CAST SHADOW === -->
    <path d="M 244,284 L 244,302 C 244,307 268,307 268,302 L 268,284 Z"
      fill="#F7CCB5" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <ellipse cx="256" cy="294" rx="13" ry="6" fill="#E3A991" opacity="0.68"/>

    <!-- === EARS (3/4 asymmetry: left ear fuller/closer, right ear softly tucked) === -->
    <!-- Left ear -->
    <path d="
      M 176,227
      C 162,228 159,248 166,258
      C 172,265 180,263 182,256 Z"
      fill="#FFE2CF" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 174,237 C 169,240 169,249 175,253"
      fill="none" stroke="#D89885" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Right ear (smaller/tucked back in 3/4 view) -->
    <path d="
      M 336,229
      C 345,231 347,247 341,255
      C 338,260 332,260 330,254 Z"
      fill="#F6CCB6" stroke="{INK}" stroke-width="2.9" stroke-linejoin="round"/>
    <path d="M 336,238 C 340,241 340,248 336,251"
      fill="none" stroke="#D29280" stroke-width="2" stroke-linecap="round"/>

    <!-- === HEAD (signature LINE PLAY 3/4 squishy-mochi cheek silhouette!) === -->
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

    <!-- Soft cel shadow along lower jaw & subtle 3/4 far cheek -->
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

# ---------------------------------------------------------------------------
# LAYER 4A: outfit_01_nu_uniform.png (zIndex: 40)
# ชุดนิสิต ม.นเรศวร: Crisp ivory-white student blouse w/ soft pastel folds,
# neat collar, navy ribbon tie w/ NU orange accent knot & gold NU crest pin,
# pleated navy skirt + gold belt buckle, white crew socks, glossy Mary Janes.
# ---------------------------------------------------------------------------
LAYER_OUTFIT_01 = f"""
  <g id="layer-outfit-01-nu-uniform">
    <!-- === WHITE CREW SOCKS === -->
    <!-- Left sock -->
    <path d="
      M 223,413
      Q 236,417 249,413
      L 249,436 L 223,436 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 224,418 Q 236,421 248,418" fill="none" stroke="#DCD9EC" stroke-width="1.8"/>
    <path d="M 226,423 L 226,433" stroke="#E8E4F2" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Right sock -->
    <path d="
      M 264,413
      Q 277,417 290,413
      L 290,436 L 264,436 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 265,418 Q 277,421 289,418" fill="none" stroke="#DCD9EC" stroke-width="1.8"/>
    <path d="M 268,423 L 268,433" stroke="#E8E4F2" stroke-width="2.2" stroke-linecap="round"/>

    <!-- === GLOSSY MARY JANE STUDENT SHOES (3/4 subtle toe turn right, soles on y=448) === -->
    <!-- Left shoe -->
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

    <!-- Right shoe (gently angled right for 3/4 stance) -->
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

    <!-- === PLEATED DARK NAVY NU STUDENT SKIRT === -->
    <path d="
      M 222,354
      Q 257,359 290,354
      L 305,394
      C 293,402 277,405 257,405
      C 237,405 220,402 208,394 Z"
      fill="url(#skirtNavyGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Soft cel pleats (3/4 shifted centerline x=259) -->
    <path d="M 232,359 L 222,399" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 245,361 L 241,403" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 259,361 L 260,404" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 272,361 L 277,403" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 283,359 L 293,399" stroke="#181F33" stroke-width="2.2" stroke-linecap="round"/>
    <!-- Subtle silky pleat sheen -->
    <path d="M 237,364 L 230,398" stroke="#596A96" stroke-width="2.6" stroke-linecap="round" opacity="0.50"/>
    <path d="M 265,364 L 268,401" stroke="#596A96" stroke-width="2.6" stroke-linecap="round" opacity="0.50"/>
    <!-- Skirt hem subtle rim -->
    <path d="M 212,392 Q 257,404 301,392" fill="none" stroke="#4D5C82" stroke-width="1.5" opacity="0.5"/>

    <!-- Waistband & NU belt with gold buckle -->
    <path d="M 222,352 Q 257,358 290,352 L 291,361 Q 257,367 221,361 Z"
      fill="#1E253B" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="253" y="355" width="12" height="9" rx="2.2"
      fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1.8"/>
    <circle cx="259" cy="359.5" r="1.8" fill="#F58220"/>

    <!-- === CRISP WHITE SHORT-SLEEVE STUDENT BLOUSE === -->
    <!-- Left short sleeve (placed cleanly behind torso edge with smooth shoulder join) -->
    <path d="
      M 228,303
      C 210,308 201,322 199,337
      Q 212,342 225,337
      L 231,318 Z"
      fill="url(#shirtWhiteGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 201,333 Q 213,337 224,333" fill="none" stroke="#D2D2E6" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Right short sleeve -->
    <path d="
      M 284,303
      C 300,308 309,322 311,336
      Q 300,341 287,337
      L 281,318 Z"
      fill="url(#shirtWhiteGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,333 Q 300,336 310,332" fill="none" stroke="#D2D2E6" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Main blouse torso -->
    <path d="
      M 241,298
      L 271,298
      C 281,301 289,305 291,315
      L 290,354
      Q 257,361 222,354
      L 221,315
      C 223,305 231,301 241,298 Z"
      fill="url(#shirtWhiteGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- Soft shoulder join masks so blouse flows smoothly into sleeves -->
    <path d="M 221,314 Q 223,306 230,304 L 227,322 Z" fill="url(#shirtWhiteGrad)"/>
    <path d="M 291,314 Q 289,306 282,304 L 285,322 Z" fill="url(#shirtWhiteGrad)"/>
    <path d="M 224,320 Q 222,328 222,336" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M 288,320 Q 290,328 290,336" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Soft pastel fabric folds -->
    <path d="M 230,336 Q 235,345 238,352" fill="none" stroke="#D4D2E6" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M 284,336 Q 279,344 276,352" fill="none" stroke="#D4D2E6" stroke-width="2.1" stroke-linecap="round"/>

    <!-- Placket & dainty pearl buttons (aligned to 3/4 centerline x=259) -->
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

    <!-- Cute NU Ribbon Tie (navy with orange-gold trim stripe & NU orange knot) -->
    <path d="M 254,310 L 246,328 L 253,330 L 258,314 Z"
      fill="#2B3654" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 263,310 L 271,328 L 264,330 L 260,314 Z"
      fill="#2B3654" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <!-- Tiny NU orange ribbon tip stripes -->
    <line x1="248" y1="325" x2="253" y2="327" stroke="#FFA33E" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="264" y1="327" x2="269" y2="325" stroke="#FFA33E" stroke-width="1.6" stroke-linecap="round"/>
    <!-- Ribbon bows -->
    <path d="M 257,311 C 247,306 241,313 246,319 C 250,322 255,318 258,314 Z"
      fill="#35446A" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 261,311 C 271,306 277,313 272,319 C 268,322 263,318 260,314 Z"
      fill="#35446A" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <!-- Center NU Orange-Gold jewel knot -->
    <circle cx="259" cy="313" r="4.6" fill="url(#nuOrangeGrad)" stroke="{INK}" stroke-width="2"/>
    <circle cx="257.8" cy="311.8" r="1.4" fill="#FFF4D4"/>

    <!-- NU Campus Crest / Orange-Gold Pin on character's left chest -->
    <g transform="translate(276, 326)">
      <path d="M 0,-6 L 5,-3 L 4,4 L 0,7 L -4,4 L -5,-3 Z"
        fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="0" cy="0" r="2.2" fill="#F58220"/>
      <circle cx="-1" cy="-1.5" r="0.9" fill="#FFF9D6"/>
    </g>
  </g>
"""

# ---------------------------------------------------------------------------
# LAYER 4B: outfit_02_eng_workshop.png (zIndex: 40)
# เสื้อช็อปคณะวิศวะ มน.: Maroon workshop jacket w/ NU orange-gold piping,
# shoulder tabs, utility chest pockets + NU orange badge, cream inner tee,
# relaxed cuffed denim jeans, and chunky NU orange-white sneakers.
# ---------------------------------------------------------------------------
LAYER_OUTFIT_02 = f"""
  <g id="layer-outfit-02-eng-workshop">
    <!-- === CHUNKY NU CAMPUS SNEAKERS (3/4 stance, soles resting precisely on y=448) === -->
    <!-- Left sneaker -->
    <path d="
      M 221,426
      L 249,426
      C 252,432 253,440 251,445
      C 247,448 222,448 217,445
      C 215,440 218,432 221,426 Z"
      fill="url(#sneakerOrangeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Left sneaker chunky white sole + toe cap -->
    <path d="M 217,442 Q 234,445 251,442 L 250,446 C 245,448 223,448 218,446 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 239,439 C 242,434 248,434 250,439" fill="#FFF8F0" stroke="{INK}" stroke-width="1.6"/>
    <!-- White sneaker laces -->
    <line x1="230" y1="431" x2="241" y2="431" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="231" y1="435" x2="242" y2="435" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Right sneaker (angled slightly right in 3/4) -->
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

    <!-- === RELAXED DENIM JEANS WITH ROLLED CUFFS === -->
    <path d="
      M 220,362
      L 292,362
      C 295,382 295,408 293,428
      L 263,428
      C 262,412 260,398 257,390
      C 253,398 251,412 249,428
      L 219,428
      C 217,408 217,382 220,362 Z"
      fill="url(#denimGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Denim seam & soft highlight -->
    <path d="M 257,368 L 257,389" stroke="#2D405C" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 228,378 Q 230,400 228,419" stroke="#85A6D1" stroke-width="2.8" stroke-linecap="round" opacity="0.48"/>
    <path d="M 284,378 Q 282,400 284,419" stroke="#85A6D1" stroke-width="2.8" stroke-linecap="round" opacity="0.48"/>
    <!-- Rolled denim cuffs -->
    <rect x="218" y="420" width="32" height="9" rx="3" fill="#8EADCE" stroke="{INK}" stroke-width="2.4"/>
    <rect x="262" y="420" width="32" height="9" rx="3" fill="#8EADCE" stroke="{INK}" stroke-width="2.4"/>

    <!-- === ENGINEERING WORKSHOP SHIRT (เสื้อช็อปเลือดหมู-ตัดส้ม มน.) === -->
    <!-- Left 3/4 rolled workshop sleeve (placed behind front panel for clean shoulder seam) -->
    <path d="
      M 228,302
      C 209,308 197,327 195,353
      Q 208,358 222,354
      L 228,322 Z"
      fill="url(#workshopGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 195,347 Q 208,352 222,348 L 222,355 Q 208,359 195,354 Z"
      fill="#F58220" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 205,320 Q 201,332 201,343" fill="none" stroke="#C75469" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>

    <!-- Right 3/4 rolled workshop sleeve -->
    <path d="
      M 284,302
      C 302,308 313,327 315,353
      Q 303,358 289,354
      L 283,322 Z"
      fill="url(#workshopGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,348 Q 302,352 315,347 L 315,354 Q 302,359 289,355 Z"
      fill="#F58220" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- Inner cream-white campus tee visible at V-neck & center gap -->
    <path d="
      M 241,299 Q 257,308 271,299
      L 272,374 L 240,374 Z"
      fill="#FFF9F2" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M 244,305 Q 257,312 269,305" fill="none" stroke="#E5D5C6" stroke-width="2"/>

    <!-- Main maroon workshop jacket body (gently flared Chibi cut, 3/4 centerline x=259) -->
    <!-- Left front panel -->
    <path d="
      M 242,298
      L 228,302
      C 220,305 217,312 216,322
      L 214,373
      Q 234,378 255,376
      L 255,321 L 242,298 Z"
      fill="url(#workshopGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Right front panel -->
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
    <!-- Golden drafting pen tucked in pocket -->
    <line x1="228" y1="326" x2="228" y2="336" stroke="#FFC94A" stroke-width="2.5" stroke-linecap="round"/>

    <rect x="273" y="331" width="18" height="17" rx="3"
      fill="#6B192A" stroke="{INK}" stroke-width="2"/>
    <line x1="273" y1="336" x2="291" y2="336" stroke="{INK}" stroke-width="1.8"/>
    <!-- NU Orange-Gold embroidered faculty patch -->
    <rect x="273" y="320" width="18" height="7.5" rx="2.5"
      fill="url(#nuOrangeGrad)" stroke="{INK}" stroke-width="1.5"/>
    <line x1="276" y1="323.8" x2="288" y2="323.8" stroke="#FFF4CF" stroke-width="1.7" stroke-linecap="round"/>

    <!-- Bottom jacket hem shadow -->
    <path d="M 216,368 Q 235,372 253,370" fill="none" stroke="#4D0F1C" stroke-width="2"/>
    <path d="M 265,370 Q 281,372 296,368" fill="none" stroke="#4D0F1C" stroke-width="2"/>
  </g>
"""

# ---------------------------------------------------------------------------
# LAYER 5: face_01_happy.png (zIndex: 50)
# Jewel-like LINE PLAY sparkly eyes (3/4 perspective: left slightly fuller,
# right slightly narrower), soft brows, rosy blush, joyful warm smile!
# ---------------------------------------------------------------------------
LAYER_FACE_HAPPY = f"""
  <g id="layer-face-happy">
    <!-- === ROSY CHEEK BLUSH + CUTE GLOSS HIGHLIGHTS === -->
    <ellipse cx="199" cy="260" rx="20" ry="11" fill="url(#blushGrad)"/>
    <ellipse cx="317" cy="260" rx="18" ry="10.5" fill="url(#blushGrad)"/>
    <ellipse cx="193" cy="257" rx="3.3" ry="1.8" fill="#FFFFFF" opacity="0.72" transform="rotate(-12 193 257)"/>
    <ellipse cx="322" cy="257" rx="2.9" ry="1.7" fill="#FFFFFF" opacity="0.70" transform="rotate(12 322 257)"/>

    <!-- === LEFT EYE (viewer's left — closer in 3/4, center ~222, 238) === -->
    <g id="eye-left">
      <ellipse cx="222" cy="238" rx="18.5" ry="20.5" fill="#FFFFFF"/>
      <path d="M 204,232 C 210,220 234,220 240,232 C 231,226 213,226 204,232 Z"
        fill="#E6D5DF" opacity="0.62"/>
      <!-- Jewel Iris -->
      <ellipse cx="223" cy="239" rx="15" ry="17.5" fill="url(#irisGrad)" stroke="{INK}" stroke-width="2"/>
      <ellipse cx="223" cy="245.5" rx="11.8" ry="9.2" fill="url(#irisLowerGlow)"/>
      <!-- Deep glossy pupil -->
      <ellipse cx="223" cy="238" rx="6.4" ry="8" fill="#28120F"/>
      <!-- Multi-point LINE PLAY starlight catchlights -->
      <circle cx="216" cy="230" r="5.5" fill="#FFFFFF"/>
      <circle cx="230.5" cy="245.5" r="2.8" fill="#FFFFFF" opacity="0.96"/>
      <circle cx="216.5" cy="246.5" r="1.7" fill="#FFF3C9" opacity="0.95"/>
      <circle cx="231" cy="232.5" r="1.4" fill="#FFE6F0" opacity="0.82"/>
      <!-- Soft plush curved upper eyelash -->
      <path d="
        M 199,233
        C 205,215 231,213 242,229
        C 235,222 212,221 203,234 Z"
        fill="{INK}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M 202,228 C 199,226 196,225 194,224" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Delicate lower lid accent -->
      <path d="M 210,256 Q 223,260 234,256" fill="none" stroke="#BD847B" stroke-width="1.6" stroke-linecap="round"/>
    </g>

    <!-- === RIGHT EYE (viewer's right — slightly narrower for 3/4, center ~297, 238) === -->
    <g id="eye-right">
      <ellipse cx="297" cy="238" rx="16.8" ry="20" fill="#FFFFFF"/>
      <path d="M 281,232 C 286,220 308,220 313,232 C 305,226 289,226 281,232 Z"
        fill="#E6D5DF" opacity="0.62"/>
      <!-- Jewel Iris -->
      <ellipse cx="296" cy="239" rx="13.8" ry="17.2" fill="url(#irisGrad)" stroke="{INK}" stroke-width="2"/>
      <ellipse cx="296" cy="245.5" rx="10.8" ry="9" fill="url(#irisLowerGlow)"/>
      <!-- Deep glossy pupil -->
      <ellipse cx="296" cy="238" rx="5.8" ry="7.8" fill="#28120F"/>
      <!-- Same upper-left catchlights -->
      <circle cx="289.5" cy="230" r="5.1" fill="#FFFFFF"/>
      <circle cx="302.5" cy="245.5" r="2.6" fill="#FFFFFF" opacity="0.96"/>
      <circle cx="290" cy="246.5" r="1.6" fill="#FFF3C9" opacity="0.95"/>
      <circle cx="303" cy="232.5" r="1.3" fill="#FFE6F0" opacity="0.82"/>
      <!-- Soft plush curved upper eyelash -->
      <path d="
        M 278,229
        C 289,213 312,215 317,233
        C 310,221 288,222 278,229 Z"
        fill="{INK}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M 314,228 C 317,226 319,225 321,224" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 285,256 Q 296,260 307,256" fill="none" stroke="#BD847B" stroke-width="1.6" stroke-linecap="round"/>
    </g>

    <!-- === GENTLE WARM EYEBROWS === -->
    <path d="M 209,209 Q 222,203 234,207"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>
    <path d="M 285,207 Q 297,203 308,209"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>

    <!-- === TINY BUTTON NOSE (3/4 shift x=262) === -->
    <ellipse cx="262" cy="254" rx="2.0" ry="1.3" fill="#D59582"/>

    <!-- === SWEET HAPPY LINE PLAY SMILE (3/4 shift x=261) === -->
    <path d="
      M 251,266
      Q 261,270 271,266
      C 270,277 252,277 251,266 Z"
      fill="#E56C7E" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 255,272 Q 261,269 267,272 C 265,275 257,275 255,272 Z"
      fill="#FFA3B5"/>
  </g>
"""

# ---------------------------------------------------------------------------
# LAYER 6: hair_front_01.png (zIndex: 60)
# Unified, silky sweeping LINE PLAY bangs (off-center soft feather part!) +
# cheek-framing side locks + luminous angel-ring shine + cheerful ahoge!
# ---------------------------------------------------------------------------
LAYER_HAIR_FRONT = f"""
  <g id="layer-hair-front">
    <!-- Unified Silky Crown + Sweeping Feathered Bangs + Framing Side Locks -->
    <path d="
      M 255,113
      C 312,113 351,148 352,205
      C 353,234 352,265 344,288
      C 338,302 328,308 321,304
      C 328,287 330,263 328,236
      C 327,219 324,207 319,198
      C 316,209 310,217 303,220
      C 303,207 300,196 294,188
      C 288,205 279,215 268,219
      C 270,206 268,194 263,186
      C 254,205 242,216 229,219
      C 232,206 231,195 227,188
      C 217,204 206,214 195,218
      C 196,208 195,200 192,194
      C 188,206 185,221 184,238
      C 182,264 183,287 190,304
      C 183,308 171,300 166,286
      C 158,262 157,232 159,204
      C 161,148 199,113 255,113 Z"
      fill="url(#hairMainGrad)" stroke="{INK_HAIR}" stroke-width="3.3"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Cheerful bouncy Ahoge curl (positioned slightly left of center for 3/4 charm) -->
    <path d="
      M 248,116
      C 244,100 256,91 268,96
      C 260,101 256,108 257,115 Z"
      fill="#8A5744" stroke="{INK_HAIR}" stroke-width="2.7" stroke-linejoin="round"/>

    <!-- Luminous LINE PLAY Glossy Angel-Ring Hair Highlight Band -->
    <path d="
      M 186,168
      C 202,151 225,143 255,143
      C 286,143 309,151 325,168
      C 315,164 304,167 294,161
      C 282,154 270,163 256,160
      C 242,157 229,165 217,161
      C 207,157 196,165 186,168 Z"
      fill="url(#hairShineGrad)"/>
    <!-- Specular shine pearls -->
    <ellipse cx="220" cy="154" rx="11" ry="3.8" fill="#FFF3E8" opacity="0.68" transform="rotate(-14 220 154)"/>
    <ellipse cx="290" cy="154" rx="10" ry="3.6" fill="#FFF3E8" opacity="0.62" transform="rotate(14 290 154)"/>
    <circle cx="255" cy="151.5" r="3.2" fill="#FFF3E8" opacity="0.58"/>

    <!-- Delicate inner strand flow lines -->
    <path d="M 224,173 C 218,188 212,201 205,211" fill="none" stroke="#4D2B22" stroke-width="1.7" stroke-linecap="round" opacity="0.52"/>
    <path d="M 259,171 C 254,187 248,200 241,211" fill="none" stroke="#4D2B22" stroke-width="1.7" stroke-linecap="round" opacity="0.52"/>
    <path d="M 290,174 C 287,188 282,200 276,211" fill="none" stroke="#4D2B22" stroke-width="1.7" stroke-linecap="round" opacity="0.52"/>
    <!-- Subtle cheek-lock sheen -->
    <path d="M 173,234 C 171,254 173,273 179,289" fill="none" stroke="#BC8269" stroke-width="2.5" stroke-linecap="round" opacity="0.50"/>
    <path d="M 339,236 C 341,255 339,273 333,289" fill="none" stroke="#BC8269" stroke-width="2.5" stroke-linecap="round" opacity="0.48"/>
  </g>
"""

# ---------------------------------------------------------------------------
# LAYER 7: acc_01_nu_cap_or_cat.png (zIndex: 70)
# Cute NU Orange-Cream Plush Cat-Ear Headband + Navy-Gold Ribbon & Mini Bell!
# ---------------------------------------------------------------------------
LAYER_ACC_CAT = f"""
  <g id="layer-acc-01-nu-cat">
    <!-- Curved Headband Arch hugging the crown -->
    <path d="
      M 169,175
      C 178,128 215,112 255,112
      C 296,112 333,128 342,175
      C 333,137 296,121 255,121
      C 215,121 178,137 169,175 Z"
      fill="url(#nuOrangeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 207,123 Q 255,113 303,123" fill="none" stroke="#FFE5BD" stroke-width="2" stroke-linecap="round" opacity="0.78"/>

    <!-- === LEFT PLUSH CAT EAR (closer in 3/4) === -->
    <path d="
      M 175,145
      C 166,118 170,89 183,84
      C 197,80 218,98 228,119
      C 210,124 190,134 175,145 Z"
      fill="url(#catEarOuterGrad)" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="
      M 184,134
      C 179,117 181,99 189,96
      C 197,94 210,106 217,119
      C 205,123 193,128 184,134 Z"
      fill="url(#catEarInnerGrad)" stroke="#C86D46" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 192,126 Q 198,119 205,123" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.82"/>

    <!-- === RIGHT PLUSH CAT EAR (slightly angled for 3/4) === -->
    <path d="
      M 336,145
      C 344,119 340,90 328,85
      C 314,81 294,98 284,119
      C 302,124 321,134 336,145 Z"
      fill="url(#catEarOuterGrad)" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="
      M 327,134
      C 332,117 330,100 322,97
      C 314,95 302,106 295,119
      C 307,123 318,128 327,134 Z"
      fill="url(#catEarInnerGrad)" stroke="#C86D46" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 320,126 Q 314,119 307,123" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.82"/>

    <!-- === NAVY & GOLD RIBBON BOW + MINI GOLDEN BELL === -->
    <g transform="translate(314, 128) rotate(22)">
      <path d="M -3,4 L -11,17 L -4,15 L -1,6 Z" fill="#2D395B" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 3,4 L 11,17 L 4,15 L 1,6 Z" fill="#2D395B" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M -2,0 C -14,-11 -21,-2 -15,7 C -10,12 -3,7 -1,2 Z"
        fill="#394973" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M 2,0 C 14,-11 21,-2 15,7 C 10,12 3,7 1,2 Z"
        fill="#394973" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="0" cy="2" r="5.5" fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="2"/>
      <circle cx="-1.6" cy="0.4" r="1.6" fill="#FFFFFF" opacity="0.88"/>
      <line x1="-2.5" y1="4.5" x2="2.5" y2="4.5" stroke="{INK}" stroke-width="1.3" stroke-linecap="round"/>
    </g>
  </g>
"""


LAYERS = [
    {
        "id": "shadow",
        "label": "เงาใต้เท้า (Ground Shadow)",
        "category": "shadow",
        "zIndex": 10,
        "file": "shadow.png",
        "svg": LAYER_SHADOW,
    },
    {
        "id": "hair_back_01",
        "label": "ผมด้านหลัง ทรงประบ่าลอนนุ่ม",
        "category": "hair_back",
        "zIndex": 20,
        "file": "hair_back_01.png",
        "svg": LAYER_HAIR_BACK,
    },
    {
        "id": "body_base",
        "label": "ตัวละครฐาน Chibi 3/4",
        "category": "body",
        "zIndex": 30,
        "file": "body_base.png",
        "svg": LAYER_BODY_BASE,
    },
    {
        "id": "outfit_01_nu_uniform",
        "label": "ชุดนิสิต ม.นเรศวร (NU Uniform)",
        "category": "outfit",
        "zIndex": 40,
        "file": "outfit_01_nu_uniform.png",
        "svg": LAYER_OUTFIT_01,
    },
    {
        "id": "outfit_02_eng_workshop",
        "label": "เสื้อช็อปคณะวิศวะ มน. (NU Eng Workshop)",
        "category": "outfit",
        "zIndex": 40,
        "file": "outfit_02_eng_workshop.png",
        "svg": LAYER_OUTFIT_02,
    },
    {
        "id": "face_01_happy",
        "label": "ใบหน้ายิ้มสดใสประกายตา LINE PLAY",
        "category": "face",
        "zIndex": 50,
        "file": "face_01_happy.png",
        "svg": LAYER_FACE_HAPPY,
    },
    {
        "id": "hair_front_01",
        "label": "ผมหน้าม้าและปอยข้างพร้อมเงาผม",
        "category": "hair_front",
        "zIndex": 60,
        "file": "hair_front_01.png",
        "svg": LAYER_HAIR_FRONT,
    },
    {
        "id": "acc_01_nu_cap_or_cat",
        "label": "ที่คาดผมหูแมวส้ม-ครีม มน. (NU Cat Ears)",
        "category": "accessory",
        "zIndex": 70,
        "file": "acc_01_nu_cap_or_cat.png",
        "svg": LAYER_ACC_CAT,
    },
]

PRESETS = [
    {
        "id": "preset_01_nu_uniform",
        "label": "นิสิต มน. สายสดใส (NU Uniform)",
        "preview": "preview_composite_01.png",
        "layers": [
            "shadow",
            "hair_back_01",
            "body_base",
            "outfit_01_nu_uniform",
            "face_01_happy",
            "hair_front_01",
            "acc_01_nu_cap_or_cat",
        ],
    },
    {
        "id": "preset_02_eng_workshop",
        "label": "สายลุยเสื้อช็อปวิศวะ มน. (NU Eng Workshop)",
        "preview": "preview_composite_02.png",
        "layers": [
            "shadow",
            "hair_back_01",
            "body_base",
            "outfit_02_eng_workshop",
            "face_01_happy",
            "hair_front_01",
            "acc_01_nu_cap_or_cat",
        ],
    },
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
    img.save(png_path, "PNG")


def composite_preset(layer_ids, out_path: Path):
    layer_map = {l["id"]: l for l in LAYERS}
    ordered = sorted([layer_map[lid] for lid in layer_ids], key=lambda x: x["zIndex"])
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for l in ordered:
        part = Image.open(OUT_DIR / l["file"]).convert("RGBA")
        canvas = Image.alpha_composite(canvas, part)
    canvas.save(out_path, "PNG")
    return canvas


def make_checkerboard(w, h, cell=16):
    bg = Image.new("RGBA", (w, h), (242, 240, 245, 255))
    draw = ImageDraw.Draw(bg)
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            if ((x // cell) + (y // cell)) % 2 == 1:
                draw.rectangle([x, y, x + cell - 1, y + cell - 1], fill=(224, 220, 230, 255))
    return bg


def make_inspection_sheet(comp1: Image.Image, comp2: Image.Image):
    sheet_w, sheet_h = 1024, 1024
    sheet = Image.new("RGBA", (sheet_w, sheet_h), (252, 249, 244, 255))

    for idx, (comp, title) in enumerate([
        (comp1, "Outfit 1: NU Uniform"),
        (comp2, "Outfit 2: Eng Workshop"),
    ]):
        tile = Image.new("RGBA", (512, 512), (255, 248, 238, 255))
        draw = ImageDraw.Draw(tile)
        draw.line([(ANCHOR_X, 0), (ANCHOR_X, 512)], fill=(245, 130, 32, 85), width=1)
        draw.line([(0, ANCHOR_Y), (512, ANCHOR_Y)], fill=(245, 130, 32, 120), width=1)
        tile = Image.alpha_composite(tile, comp)
        draw = ImageDraw.Draw(tile)
        draw.ellipse([ANCHOR_X - 4, ANCHOR_Y - 4, ANCHOR_X + 4, ANCHOR_Y + 4], fill=(245, 50, 50, 220))
        draw.text((16, 14), f"{title} | Anchor ({ANCHOR_X},{ANCHOR_Y})", fill=(78, 48, 43, 255))
        sheet.paste(tile, (idx * 512, 0))

    for i, layer in enumerate(LAYERS):
        col = i % 4
        row = i // 4
        cb = make_checkerboard(256, 256, 12)
        part = Image.open(OUT_DIR / layer["file"]).convert("RGBA").resize((256, 256), Image.LANCZOS)
        cb = Image.alpha_composite(cb, part)
        d = ImageDraw.Draw(cb)
        d.rectangle([0, 0, 255, 255], outline=(180, 170, 185, 255), width=1)
        d.text((8, 6), f"z{layer['zIndex']} {layer['id']}", fill=(60, 40, 40, 255))
        sheet.paste(cb, (col * 256, 512 + row * 256))

    sheet.save(SRC_DIR / "inspection_sheet.png", "PNG")


def verify_outputs():
    print("=== VERIFICATION SUMMARY ===")
    expected_files = [l["file"] for l in LAYERS] + [p["preview"] for p in PRESETS]
    for fname in expected_files:
        p = OUT_DIR / fname
        img = Image.open(p)
        alpha = img.getchannel("A")
        amin, amax = alpha.getextrema()
        bbox = img.getbbox()
        assert img.size == (W, H), f"Wrong size for {fname}: {img.size}"
        assert img.mode == "RGBA", f"Wrong mode for {fname}: {img.mode}"
        assert amin == 0, f"No transparent pixels in {fname}"
        assert amax > 0, f"Completely blank image {fname}"
        # Check corners are fully transparent (uncropped transparent canvas)
        for cx, cy in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
            assert img.getpixel((cx, cy))[3] == 0, f"Corner ({cx},{cy}) not transparent in {fname}"
        print(
            f"OK {fname:28s} | {img.size} {img.mode} | "
            f"alpha=({amin:3d},{amax:3d}) | bbox={bbox} | {p.stat().st_size:6d} B"
        )

    # Verify bare feet are 100% covered by both outfits (no stray skin pixel below y=434)
    body = Image.open(OUT_DIR / "body_base.png").convert("RGBA")
    for outfit_name in ["outfit_01_nu_uniform.png", "outfit_02_eng_workshop.png"]:
        outfit = Image.open(OUT_DIR / outfit_name).convert("RGBA")
        exposed = 0
        for y in range(436, 450):
            for x in range(200, 312):
                ba = body.getpixel((x, y))[3]
                oa = outfit.getpixel((x, y))[3]
                if ba > 128 and oa < 128:
                    exposed += 1
        print(f"FOOT COVERAGE CHECK ({outfit_name}): exposed_body_pixels_below_y436 = {exposed}")


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SRC_DIR.mkdir(parents=True, exist_ok=True)

    master_inner = "\n".join(l["svg"] for l in LAYERS)
    (SRC_DIR / "master_avatar.svg").write_text(wrap_svg(master_inner), encoding="utf-8")

    for layer in LAYERS:
        svg_file = SRC_DIR / f"{layer['id']}.svg"
        png_file = OUT_DIR / layer["file"]
        svg_file.write_text(wrap_svg(layer["svg"]), encoding="utf-8")
        render_svg_to_png(svg_file, png_file)

    comp1 = composite_preset(PRESETS[0]["layers"], OUT_DIR / PRESETS[0]["preview"])
    comp2 = composite_preset(PRESETS[1]["layers"], OUT_DIR / PRESETS[1]["preview"])

    catalog = {
        "name": "NU CONNECT Chibi Avatar Prototype",
        "version": "1.0.0",
        "style": "LINE PLAY-inspired HD 2.5D Chibi Paper-Doll (3/4 standing)",
        "canvas": {
            "width": W,
            "height": H,
            "format": "PNG-RGBA",
            "cropped": False,
        },
        "anchor": {
            "x": ANCHOR_X,
            "y": ANCHOR_Y,
            "normalizedX": round(ANCHOR_X / W, 4),
            "normalizedY": round(ANCHOR_Y / H, 4),
            "description": "Center bottom of feet / center of ground floor shadow",
        },
        "layers": [
            {
                "id": l["id"],
                "label": l["label"],
                "category": l["category"],
                "zIndex": l["zIndex"],
                "file": l["file"],
            }
            for l in sorted(LAYERS, key=lambda x: (x["zIndex"], x["id"]))
        ],
        "presets": PRESETS,
    }
    (OUT_DIR / "avatar-catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    make_inspection_sheet(comp1, comp2)
    verify_outputs()


if __name__ == "__main__":
    main()
