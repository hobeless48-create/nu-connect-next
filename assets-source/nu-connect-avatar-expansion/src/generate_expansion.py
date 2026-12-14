#!/usr/bin/env python3
"""
NU CONNECT — LINE PLAY-inspired Chibi Avatar Wardrobe Expansion (v2)
Generates 14 new modular SVG layers (512x512, anchor at 256, 448) aligned
precisely to body_base.png from nu-connect-avatar-poc, renders to 512x512
RGBA transparent PNGs via rsvg-convert, produces avatar-catalog-v2.json
(22 layers total, 5 presets), preview_composite_03..05.png, and
preview_expansion_grid.png (light + dark #141B29 halo check + mix-and-match).

Does NOT modify nu-connect-avatar-poc/ or nu-connect-web/.
"""

import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

SRC_DIR = Path(__file__).resolve().parent
OUT_DIR = SRC_DIR.parent
BASE_DIR = OUT_DIR.parent / "nu-connect-avatar-poc/assets/avatar"

W, H = 512, 512
ANCHOR_X, ANCHOR_Y = 256, 448

# Exact warm LINE PLAY ink palette matching v1
INK = "#4D2F2A"
INK_SOFT = "#7C5248"
INK_HAIR_DARK = "#2B1E24"
INK_HAIR_BROWN = "#3E231B"
INK_HAIR_CARAMEL = "#5E3219"

SHARED_DEFS = """
  <defs>
    <!-- Skin tone for held-object fingers matching body_base -->
    <linearGradient id="skinHandGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#FFF2E8"/>
      <stop offset="60%" stop-color="#FFE1CE"/>
      <stop offset="100%" stop-color="#F4C3AC"/>
    </linearGradient>

    <!-- Cheek blush gradients matching face_01 -->
    <radialGradient id="blushGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF789A" stop-opacity="0.62"/>
      <stop offset="52%" stop-color="#FF9DB6" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#FFB9CA" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="blushSoftGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF8DA8" stop-opacity="0.38"/>
      <stop offset="60%" stop-color="#FFB0C2" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#FFB9CA" stop-opacity="0"/>
    </radialGradient>

    <!-- Eye iris gradients matching face_01 -->
    <linearGradient id="irisGrad" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stop-color="#311815"/>
      <stop offset="38%" stop-color="#613326"/>
      <stop offset="72%" stop-color="#BC6F44"/>
      <stop offset="100%" stop-color="#F7BF72"/>
    </linearGradient>
    <linearGradient id="irisFocusedGrad" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stop-color="#291412"/>
      <stop offset="44%" stop-color="#572D24"/>
      <stop offset="78%" stop-color="#A6603E"/>
      <stop offset="100%" stop-color="#E6A65F"/>
    </linearGradient>
    <radialGradient id="irisLowerGlow" cx="50%" cy="76%" r="50%">
      <stop offset="0%" stop-color="#FFF0BC" stop-opacity="0.95"/>
      <stop offset="60%" stop-color="#F6B05E" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#F6B05E" stop-opacity="0"/>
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

    <!-- Hair 02: Soft Espresso-Black Bob -->
    <linearGradient id="hairBobMainGrad" x1="30%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#53424A"/>
      <stop offset="38%" stop-color="#3A2C33"/>
      <stop offset="82%" stop-color="#271D23"/>
      <stop offset="100%" stop-color="#1E161B"/>
    </linearGradient>
    <linearGradient id="hairBobBackGrad" x1="40%" y1="0%" x2="60%" y2="100%">
      <stop offset="0%" stop-color="#35282F"/>
      <stop offset="55%" stop-color="#2B2026"/>
      <stop offset="100%" stop-color="#1B1318"/>
    </linearGradient>
    <linearGradient id="hairBobShineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F7E4EE" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#B090A1" stop-opacity="0.14"/>
    </linearGradient>

    <!-- Hair 03: Sporty Short Dark Brown -->
    <linearGradient id="hairShortMainGrad" x1="30%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#765140"/>
      <stop offset="40%" stop-color="#55362A"/>
      <stop offset="84%" stop-color="#3F251C"/>
      <stop offset="100%" stop-color="#321C15"/>
    </linearGradient>
    <linearGradient id="hairShortBackGrad" x1="40%" y1="0%" x2="60%" y2="100%">
      <stop offset="0%" stop-color="#4A2E24"/>
      <stop offset="100%" stop-color="#321D16"/>
    </linearGradient>
    <linearGradient id="hairShortShineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFE6D4" stop-opacity="0.68"/>
      <stop offset="100%" stop-color="#C79277" stop-opacity="0.14"/>
    </linearGradient>

    <!-- Hair 04: Warm Caramel High Ponytail -->
    <linearGradient id="hairCaramelMainGrad" x1="28%" y1="0%" x2="72%" y2="100%">
      <stop offset="0%" stop-color="#E5A260"/>
      <stop offset="40%" stop-color="#C47B3D"/>
      <stop offset="84%" stop-color="#9E5B29"/>
      <stop offset="100%" stop-color="#84481E"/>
    </linearGradient>
    <linearGradient id="hairCaramelTailGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#D8914E"/>
      <stop offset="50%" stop-color="#B56C32"/>
      <stop offset="100%" stop-color="#894B20"/>
    </linearGradient>
    <linearGradient id="hairCaramelShineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF7DC" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#F2C07E" stop-opacity="0.16"/>
    </linearGradient>

    <!-- Accessory 02: Study Glasses -->
    <linearGradient id="glassesFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#9A6042"/>
      <stop offset="50%" stop-color="#6E3E29"/>
      <stop offset="100%" stop-color="#4F2B1D"/>
    </linearGradient>

    <!-- Accessory 03: Pastel Orange-Cream Headphones -->
    <linearGradient id="hpBandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFC06B"/>
      <stop offset="50%" stop-color="#F58220"/>
      <stop offset="100%" stop-color="#D66010"/>
    </linearGradient>
    <linearGradient id="hpCreamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="65%" stop-color="#F8ECDD"/>
      <stop offset="100%" stop-color="#E3CEB8"/>
    </linearGradient>

    <!-- Accessory 04: Tha Pho Iced Thai Tea Cup -->
    <linearGradient id="thaiTeaGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#FF9B42"/>
      <stop offset="45%" stop-color="#EA6E1D"/>
      <stop offset="100%" stop-color="#C4480E"/>
    </linearGradient>
    <linearGradient id="kraftSleeveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E8C399"/>
      <stop offset="60%" stop-color="#D4A473"/>
      <stop offset="100%" stop-color="#B88555"/>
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


# ===========================================================================
# OUTFIT 03: outfit_03_med_coat.png (zIndex: 40)
# เสื้อกาวน์แพทย์/วิทย์สุขภาพ มน. (White lab coat over pastel mint scrubs,
# stethoscope, NU lanyard ID badge, slate clinical trousers, clean white-mint sneakers)
# ===========================================================================
LAYER_OUTFIT_03 = f"""
  <g id="layer-outfit-03-med-coat">
    <!-- === CLINICAL WHITE-MINT COMFORT SNEAKERS (soles resting on y=448) === -->
    <!-- Left sneaker -->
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

    <!-- Right sneaker -->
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

    <!-- === TAILORED SLATE-NAVY CLINICAL TROUSERS === -->
    <path d="
      M 221,360
      L 291,360
      C 294,382 294,408 292,428
      L 264,428
      C 262,412 260,398 257,390
      C 253,398 251,412 249,428
      L 220,428
      C 218,408 218,382 221,360 Z"
      fill="url(#medPantsGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Pressed trouser creases -->
    <path d="M 234,378 L 233,421" stroke="#6B82A1" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
    <path d="M 279,378 L 280,421" stroke="#6B82A1" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>

    <!-- === LAB COAT SLEEVES (covering arms cleanly, leaving hands visible for cup!) === -->
    <!-- Left sleeve -->
    <path d="
      M 228,302
      C 209,308 197,327 195,353
      Q 208,358 222,354
      L 228,322 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 196,348 Q 209,353 222,349" fill="none" stroke="#C7D6E4" stroke-width="2" stroke-linecap="round"/>

    <!-- Right sleeve -->
    <path d="
      M 284,302
      C 302,308 313,327 315,353
      Q 303,358 289,354
      L 283,322 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,349 Q 302,353 314,348" fill="none" stroke="#C7D6E4" stroke-width="2" stroke-linecap="round"/>

    <!-- === INNER MINT MEDICAL SCRUB TOP (100% covers torso & undergarments) === -->
    <path d="
      M 238,298
      Q 257,308 274,298
      L 284,376
      Q 257,382 228,376 Z"
      fill="url(#scrubMintGrad)" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <!-- V-neck trim on scrub -->
    <path d="M 244,300 L 258,318 L 270,300" fill="none" stroke="#3D8C7D" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M 244,300 L 258,314 L 270,300 Q 257,305 244,300 Z" fill="#FFE4D3" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>

    <!-- === NU ORANGE LANYARD & CLINICAL ID CARD === -->
    <path d="M 247,301 L 257,336 L 268,301" fill="none" stroke="#F58220" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 247,301 L 257,336 L 268,301" fill="none" stroke="#FFD28A" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Metal lanyard clip -->
    <rect x="254.5" y="335" width="5" height="5" rx="1.2" fill="url(#metalSilverGrad)" stroke="{INK}" stroke-width="1.2"/>
    <!-- Student / Health Sciences ID Card -->
    <rect x="249" y="340" width="16" height="21" rx="2.8" fill="#FFFFFF" stroke="{INK}" stroke-width="1.8"/>
    <rect x="249" y="340" width="16" height="5.5" rx="2" fill="#F58220"/>
    <rect x="251.5" y="347.5" width="5.5" height="6.5" rx="1" fill="#A9DDD2" stroke="#538D83" stroke-width="0.9"/>
    <line x1="258.5" y1="349.5" x2="263" y2="349.5" stroke="#8C9DB0" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="258.5" y1="352.5" x2="262.5" y2="352.5" stroke="#8C9DB0" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="252" y1="357.5" x2="262.5" y2="357.5" stroke="#C5D2DF" stroke-width="1.4" stroke-linecap="round"/>

    <!-- === CRISP WHITE DOCTOR / HEALTH SCIENCES LAB COAT PANELS === -->
    <!-- Left coat panel (flares gently to mid-thigh y=396) -->
    <path d="
      M 241,298
      L 228,302
      C 220,305 217,312 216,322
      L 210,393
      Q 230,399 249,396
      L 249,322 L 241,298 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Right coat panel -->
    <path d="
      M 271,298
      L 284,302
      C 292,305 295,312 296,322
      L 302,393
      Q 284,399 267,396
      L 267,322 L 271,298 Z"
      fill="url(#labCoatGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- Soft pastel blue-grey coat shadow folds -->
    <path d="M 218,354 Q 216,374 215,390" fill="none" stroke="#CBD8E6" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M 294,354 Q 296,374 297,390" fill="none" stroke="#CBD8E6" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Structured coat lapels -->
    <path d="M 241,298 L 228,311 L 235,315 L 231,320 L 248,334 L 248,317 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 271,298 L 284,311 L 277,315 L 281,320 L 267,334 L 267,317 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- Lab coat lower hip pockets -->
    <path d="M 216,363 L 237,363 L 237,381 Q 226.5,384 216,381 Z"
      fill="#F2F6FA" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 276,363 L 296,363 L 296,381 Q 286,384 276,381 Z"
      fill="#F2F6FA" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>

    <!-- Upper chest pocket with cute NU crest & clinical pen (shifted right clear of stethoscope) -->
    <rect x="280" y="330" width="14" height="14" rx="2.5"
      fill="#F2F6FA" stroke="{INK}" stroke-width="1.8"/>
    <line x1="284" y1="324" x2="284" y2="333" stroke="#F58220" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="290" cy="337" r="2.3" fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1.1"/>

    <!-- Coat buttons -->
    <circle cx="244" cy="353" r="2.1" fill="#D4DFEC" stroke="{INK}" stroke-width="1.2"/>
    <circle cx="244" cy="370" r="2.1" fill="#D4DFEC" stroke="{INK}" stroke-width="1.2"/>

    <!-- === DRAPED STETHOSCOPE AROUND NECK === -->
    <!-- Tubing curving around collar and down both lapels -->
    <path d="
      M 239,301
      C 231,309 229,324 233,341
      C 235,349 239,353 242,352"
      fill="none" stroke="{INK}" stroke-width="5.6" stroke-linecap="round"/>
    <path d="
      M 239,301
      C 231,309 229,324 233,341
      C 235,349 239,353 242,352"
      fill="none" stroke="#364A6B" stroke-width="3.2" stroke-linecap="round"/>

    <path d="
      M 272,301
      C 278,310 279,324 277,340
      C 276,348 275,353 273,356"
      fill="none" stroke="{INK}" stroke-width="5.6" stroke-linecap="round"/>
    <path d="
      M 272,301
      C 278,310 279,324 277,340
      C 276,348 275,353 273,356"
      fill="none" stroke="#364A6B" stroke-width="3.2" stroke-linecap="round"/>

    <!-- Stethoscope metallic earpieces on left lapel -->
    <path d="M 236,342 L 231,352 M 239,343 L 243,352" stroke="#B7C5D4" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="230.5" cy="353" r="2.6" fill="#2A3548" stroke="{INK}" stroke-width="1.2"/>
    <circle cx="243.5" cy="353" r="2.6" fill="#2A3548" stroke="{INK}" stroke-width="1.2"/>

    <!-- Stethoscope glossy round diaphragm chestpiece on right lapel -->
    <circle cx="273" cy="357" r="6.2" fill="url(#metalSilverGrad)" stroke="{INK}" stroke-width="2"/>
    <circle cx="273" cy="357" r="3.2" fill="#EBF4F8" stroke="#7E91A6" stroke-width="1"/>
    <circle cx="271.5" cy="355.5" r="1.2" fill="#FFFFFF"/>
  </g>
"""

# ===========================================================================
# OUTFIT 04: outfit_04_nu_hoodie.png (zIndex: 40)
# เสื้อฮู้ดดี้สตรีท มน. (NU Orange-Cream colorblock pullover hoodie with vector
# "NU" varsity logo, drawstrings, kangaroo pocket, charcoal joggers, chunky sneakers)
# ===========================================================================
LAYER_OUTFIT_04 = f"""
  <g id="layer-outfit-04-nu-hoodie">
    <!-- === CHUNKY STREET SNEAKERS (cream + charcoal + NU orange accent, soles on y=448) === -->
    <!-- Left sneaker -->
    <path d="
      M 221,426
      L 249,426
      C 252,432 253,440 251,445
      C 247,448 222,448 217,445
      C 215,440 218,432 221,426 Z"
      fill="url(#streetShoeGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Charcoal collar trim & orange swoosh stripe -->
    <path d="M 221,426 L 249,426 L 249,431 L 220,431 Z" fill="#3E4354" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 220,437 Q 234,440 248,435" fill="none" stroke="#F58220" stroke-width="3.2" stroke-linecap="round"/>
    <!-- Thick white street sole -->
    <path d="M 217,442 Q 234,445 251,442 L 250,446 C 245,448 223,448 218,446 Z"
      fill="#FFFFFF" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- Right sneaker -->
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

    <!-- === COMFY CHARCOAL STREET JOGGER PANTS === -->
    <path d="
      M 220,366
      L 292,366
      C 296,385 296,408 293,427
      L 263,427
      C 262,412 260,399 257,392
      C 253,399 251,412 249,427
      L 219,427
      C 216,408 216,385 220,366 Z"
      fill="url(#joggerGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Subtle cream athletic side stripes -->
    <path d="M 222,374 Q 220,398 222,421" fill="none" stroke="#F5E8D8" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
    <path d="M 290,374 Q 292,398 290,421" fill="none" stroke="#F5E8D8" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
    <!-- Ribbed jogger ankle cuffs -->
    <rect x="219" y="420" width="31" height="8.5" rx="3" fill="#2E3240" stroke="{INK}" stroke-width="2.3"/>
    <rect x="262" y="420" width="31" height="8.5" rx="3" fill="#2E3240" stroke="{INK}" stroke-width="2.3"/>

    <!-- === COLORBLOCK CREAM RAGLAN SLEEVES WITH NU ORANGE RIBBED CUFFS === -->
    <!-- Left hoodie sleeve -->
    <path d="
      M 228,302
      C 208,308 195,327 194,353
      Q 208,359 222,354
      L 228,322 Z"
      fill="url(#hoodieCreamGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 194,346 Q 208,352 222,347 L 222,355 Q 208,360 194,354 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <!-- Sleeve orange racing stripe -->
    <path d="M 210,312 Q 203,328 202,344" fill="none" stroke="#F58220" stroke-width="2.8" stroke-linecap="round" opacity="0.75"/>

    <!-- Right hoodie sleeve -->
    <path d="
      M 284,302
      C 303,308 315,327 316,353
      Q 303,359 289,354
      L 283,322 Z"
      fill="url(#hoodieCreamGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,347 Q 303,352 316,346 L 316,354 Q 303,360 289,355 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M 302,312 Q 308,328 309,344" fill="none" stroke="#F58220" stroke-width="2.8" stroke-linecap="round" opacity="0.75"/>

    <!-- === COZY OVERSIZED NU ORANGE HOODIE BODY === -->
    <path d="
      M 239,297
      L 273,297
      C 285,301 294,307 296,319
      L 298,373
      Q 257,382 214,373
      L 216,319
      C 218,307 227,301 239,297 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- Cream colorblock upper chest band / stripe -->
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
    <!-- Subtle ribbed lines -->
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

    <!-- === VECTOR VARSITY "NU" EMBROIDERED LOGO (font-independent!) === -->
    <!-- Stylized varsity shield/badge underline -->
    <g id="nu-varsity-logo" transform="translate(256, 338.5)">
      <!-- Letter N -->
      <path d="M -14,6.5 L -14,-6.5 L -10,-6.5 L -4,1.8 L -4,-6.5 L 0,-6.5 L 0,6.5 L -4,6.5 L -10,-1.8 L -10,6.5 Z"
        fill="#F58220" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <!-- Letter U -->
      <path d="M 4,-6.5 L 8,-6.5 L 8,1.3 C 8,3.3 9.5,4.1 11,4.1 C 12.5,4.1 14,3.3 14,1.3 L 14,-6.5 L 18,-6.5 L 18,1.6 C 18,5.4 15,7.2 11,7.2 C 7,7.2 4,5.4 4,1.6 Z"
        fill="#F58220" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>
    </g>

    <!-- === PLUSH BUNCHED HOOD COLLAR (below chin y=296, hugs neck snugly) === -->
    <path d="
      M 234,297
      C 228,303 230,313 242,315
      Q 257,319 272,315
      C 284,313 286,303 280,297
      C 271,304 243,304 234,297 Z"
      fill="url(#hoodieOrangeGrad)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 241,304 Q 257,311 273,304" fill="none" stroke="#C4510A" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Cream hoodie drawstrings with golden aglet tips (shortened cleanly above NU logo) -->
    <path d="M 247,312 C 245,317 244,321 245,324" fill="none" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M 247,312 C 245,317 244,321 245,324" fill="none" stroke="#FFFBF2" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="245" cy="324.8" r="1.9" fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1"/>

    <path d="M 268,312 C 270,317 271,321 270,324" fill="none" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M 268,312 C 270,317 271,321 270,324" fill="none" stroke="#FFFBF2" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="270" cy="324.8" r="1.9" fill="url(#goldPinGrad)" stroke="{INK}" stroke-width="1"/>
  </g>
"""

# ===========================================================================
# OUTFIT 05: outfit_05_cafe_casual.png (zIndex: 40)
# ชุดลำลองสายคาเฟ่ท่าโพธิ์ (Cream tee + Pastel Matcha knitted cardigan +
# Latte beige A-line skirt + cream canvas crossbody tote on right hip +
# cream ribbed socks + caramel café loafers)
# ===========================================================================
LAYER_OUTFIT_05 = f"""
  <g id="layer-outfit-05-cafe-casual">
    <!-- === CREAM KNIT RIBBED SOCKS === -->
    <path d="M 223,413 Q 236,417 249,413 L 249,436 L 223,436 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 224,418 Q 236,421 248,418" fill="none" stroke="#E5D5BC" stroke-width="1.8"/>

    <path d="M 264,413 Q 277,417 290,413 L 290,436 L 264,436 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 265,418 Q 277,421 289,418" fill="none" stroke="#E5D5BC" stroke-width="1.8"/>

    <!-- === CARAMEL CAFE LOAFERS (soles resting precisely on y=448) === -->
    <!-- Left loafer -->
    <path d="
      M 221,430
      C 219,435 218,441 220,445
      C 223,448 247,448 251,445
      C 254,441 251,434 248,430
      C 242,434 228,434 221,430 Z"
      fill="url(#loaferCaramelGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 224,435 Q 236,438 247,435" fill="none" stroke="#F7E3CA" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="235" cy="442" rx="6" ry="2" fill="#FFF3E0" opacity="0.28"/>

    <!-- Right loafer -->
    <path d="
      M 265,430
      C 263,434 262,443 266,446
      C 270,448 294,448 297,444
      C 299,440 295,434 291,430
      C 284,434 271,434 265,430 Z"
      fill="url(#loaferCaramelGrad)" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M 267,435 Q 279,438 290,435" fill="none" stroke="#F7E3CA" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="282" cy="442" rx="6" ry="2" fill="#FFF3E0" opacity="0.28"/>

    <!-- === HIGH-WAISTED WARM LATTE-BEIGE A-LINE SKIRT === -->
    <path d="
      M 222,355
      Q 257,361 290,355
      L 304,401
      C 292,409 276,412 257,412
      C 238,412 221,409 209,401 Z"
      fill="url(#latteSkirtGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Soft cottagecore skirt folds -->
    <path d="M 237,364 L 228,406" stroke="#9B724E" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    <path d="M 258,365 L 259,409" stroke="#9B724E" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    <path d="M 278,364 L 286,406" stroke="#9B724E" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    <path d="M 244,368 L 240,404" stroke="#F5DFC6" stroke-width="2.4" stroke-linecap="round" opacity="0.48"/>
    <path d="M 268,368 L 273,404" stroke="#F5DFC6" stroke-width="2.4" stroke-linecap="round" opacity="0.48"/>
    <!-- Skirt waistband + wooden button -->
    <path d="M 222,353 Q 257,359 290,353 L 291,362 Q 257,368 221,362 Z"
      fill="#B88E68" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <circle cx="259" cy="360" r="3.2" fill="#7D4C2D" stroke="{INK}" stroke-width="1.4"/>

    <!-- === COZY MATCHA-GREEN KNIT CARDIGAN SLEEVES (slightly puffy, hands free!) === -->
    <!-- Left sleeve -->
    <path d="
      M 228,303
      C 208,308 196,328 195,352
      Q 208,358 222,353
      L 228,322 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 195,346 Q 208,351 222,347 L 222,354 Q 208,359 195,353 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>

    <!-- Right sleeve -->
    <path d="
      M 284,303
      C 303,308 314,328 315,352
      Q 303,358 289,353
      L 283,322 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 289,347 Q 302,351 315,346 L 315,353 Q 302,359 289,354 Z"
      fill="#FFF8EC" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>

    <!-- === SOFT CREAM INNER CAFE BLOUSE === -->
    <path d="
      M 238,298
      Q 257,306 274,298
      L 276,363
      Q 257,368 236,363 Z"
      fill="#FFFBF2" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <!-- Delicate scalloped neckline -->
    <path d="M 244,303 Q 250,308 257,306 Q 264,308 270,303"
      fill="none" stroke="#DECBB4" stroke-width="2" stroke-linecap="round"/>

    <!-- === PASTEL MATCHA CARDIGAN FRONT PANELS === -->
    <!-- Left panel -->
    <path d="
      M 241,298
      L 228,302
      C 220,305 217,312 216,322
      L 215,367
      Q 234,372 251,369
      L 251,324 L 241,298 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Right panel -->
    <path d="
      M 271,298
      L 284,302
      C 292,305 295,312 296,322
      L 297,367
      Q 280,372 265,369
      L 265,324 L 271,298 Z"
      fill="url(#matchaCardiganGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>

    <!-- Warm cream knit trim along V-opening and hem -->
    <path d="M 241,300 L 250,325 L 250,367" fill="none" stroke="#FFF8EC" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M 271,300 L 266,325 L 266,367" fill="none" stroke="#FFF8EC" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M 217,365 Q 234,369 250,367" fill="none" stroke="#FFF8EC" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 266,367 Q 281,369 295,365" fill="none" stroke="#FFF8EC" stroke-width="3.2" stroke-linecap="round"/>

    <!-- Cute mini cable-knit pockets & wooden cardigan buttons -->
    <rect x="221" y="344" width="16" height="14" rx="3" fill="#82B574" stroke="{INK}" stroke-width="1.8"/>
    <rect x="276" y="344" width="16" height="14" rx="3" fill="#82B574" stroke="{INK}" stroke-width="1.8"/>
    <circle cx="249" cy="336" r="2.5" fill="#9A623C" stroke="{INK}" stroke-width="1.3"/>
    <circle cx="249" cy="351" r="2.5" fill="#9A623C" stroke="{INK}" stroke-width="1.3"/>

    <!-- === THA PHO CANVAS CROSSBODY TOTE BAG (sits cleanly at viewer's RIGHT hip so left hand stays free for Thai Tea!) === -->
    <!-- Diagonal canvas strap across torso -->
    <path d="M 232,301 C 251,322 273,347 297,372"
      fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M 232,301 C 251,322 273,347 297,372"
      fill="none" stroke="#F8ECDC" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M 233,302 C 251,322 273,347 296,371"
      fill="none" stroke="#D9C3A8" stroke-width="1.2" stroke-dasharray="3 3" stroke-linecap="round"/>

    <!-- Cute canvas tote pouch hanging at right hip -->
    <g transform="translate(304, 386) rotate(-7)">
      <path d="M -14,-16 L 14,-16 L 17,15 C 17,19 13,21 0,21 C -13,21 -17,19 -17,15 Z"
        fill="url(#toteCanvasGrad)" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Tote top hem stitch -->
      <line x1="-13" y1="-11" x2="13" y2="-11" stroke="#D8C2A8" stroke-width="1.5" stroke-dasharray="2.5 2"/>
      <!-- Tiny printed coffee-leaf emblem on tote -->
      <circle cx="0" cy="4" r="7" fill="#E8F2E2" stroke="#85B378" stroke-width="1.2"/>
      <path d="M -3,7 C -4,2 0,-1 4,1 C 3,5 0,7 -3,7 Z" fill="#75A668" stroke="{INK}" stroke-width="1"/>
      <circle cx="4.5" cy="-1.5" r="1.4" fill="#F58220"/>
    </g>
  </g>
"""

# ===========================================================================
# HAIR 02: hair_back_02_bob.png (z20) + hair_front_02_bob.png (z60)
# ทรงบ๊อบสั้นน่ารัก สีน้ำตาลเข้ม/ดำนุ่ม (Cute C-curl chin-length soft espresso bob)
# ===========================================================================
LAYER_HAIR_BACK_02 = f"""
  <g id="layer-hair-back-02-bob">
    <!-- Bouncy rounded chin-length bob back silhouette (tucked inward at y=296..312) -->
    <path d="
      M 176,174
      C 156,204 152,246 158,280
      C 162,299 175,311 196,312
      C 214,313 234,310 256,310
      C 278,310 298,313 316,311
      C 336,309 349,297 352,278
      C 356,245 352,204 333,174
      C 314,146 286,136 255,136
      C 224,136 195,146 176,174 Z"
      fill="url(#hairBobBackGrad)" stroke="{INK_HAIR_DARK}" stroke-width="3.2"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Soft tucked C-curl edge highlights -->
    <path d="M 167,276 C 170,295 182,304 200,304"
      fill="none" stroke="#6B5561" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
    <path d="M 343,276 C 340,295 328,304 310,304"
      fill="none" stroke="#6B5561" stroke-width="4" stroke-linecap="round" opacity="0.55"/>

    <!-- Subtle ambient occlusion behind neck -->
    <ellipse cx="256" cy="300" rx="42" ry="18" fill="#130C10" opacity="0.32" filter="url(#softBlur4)"/>
  </g>
"""

LAYER_HAIR_FRONT_02 = f"""
  <g id="layer-hair-front-02-bob">
    <!-- Rounded cute bob crown + airy see-through Korean bangs + cheek-hugging C-curl side locks -->
    <path d="
      M 255,114
      C 312,114 350,148 352,204
      C 354,234 353,268 342,288
      C 334,300 321,303 314,297
      C 324,284 329,264 328,236
      C 327,218 324,204 318,194
      C 314,206 308,213 300,215
      C 301,203 298,192 293,184
      C 286,202 278,212 267,215
      C 269,202 267,190 262,182
      C 254,201 244,212 232,215
      C 235,202 233,191 228,184
      C 219,201 208,211 197,214
      C 198,204 196,196 193,190
      C 188,203 185,219 184,237
      C 183,264 188,284 198,297
      C 191,303 177,300 169,287
      C 158,267 157,233 159,204
      C 161,148 199,114 255,114 Z"
      fill="url(#hairBobMainGrad)" stroke="{INK_HAIR_DARK}" stroke-width="3.3"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Glossy LINE PLAY angel-ring highlight band -->
    <path d="
      M 186,169
      C 202,152 225,144 255,144
      C 286,144 309,152 325,169
      C 314,165 303,167 293,161
      C 281,155 269,163 255,160
      C 242,157 229,165 217,161
      C 207,157 196,165 186,169 Z"
      fill="url(#hairBobShineGrad)"/>
    <ellipse cx="220" cy="155" rx="11" ry="3.6" fill="#FFF2F8" opacity="0.65" transform="rotate(-14 220 155)"/>
    <ellipse cx="290" cy="155" rx="10" ry="3.4" fill="#FFF2F8" opacity="0.60" transform="rotate(14 290 155)"/>

    <!-- Fine wispy hair strands -->
    <path d="M 224,173 C 219,187 213,199 207,208" fill="none" stroke="#1E141A" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
    <path d="M 258,171 C 254,186 248,198 242,208" fill="none" stroke="#1E141A" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
    <path d="M 289,174 C 286,187 281,199 275,208" fill="none" stroke="#1E141A" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>

    <!-- Cute subtle bob curve sheen on both side locks -->
    <path d="M 173,234 C 171,254 175,274 185,288" fill="none" stroke="#856C7A" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
    <path d="M 339,234 C 341,254 337,274 327,288" fill="none" stroke="#856C7A" stroke-width="2.4" stroke-linecap="round" opacity="0.52"/>

    <!-- Tiny adorable pastel cream-orange side hairpins on viewer's left temple -->
    <g transform="translate(192, 190) rotate(-18)">
      <rect x="-8" y="-3" width="16" height="4.2" rx="2.1" fill="#FFB057" stroke="{INK}" stroke-width="1.4"/>
      <rect x="-6" y="3.2" width="14" height="3.8" rx="1.9" fill="#FFF4E6" stroke="{INK}" stroke-width="1.3"/>
    </g>
  </g>
"""

# ===========================================================================
# HAIR 03: hair_back_03_short.png (z20) + hair_front_03_short.png (z60)
# ทรงผมสั้นเท่/สปอร์ต (ยูนิเซ็กซ์/นิสิตชาย) สีน้ำตาลเข้ม
# ===========================================================================
LAYER_HAIR_BACK_03 = f"""
  <g id="layer-hair-back-03-short">
    <!-- Clean tapered short nape silhouette hugging behind ears and neck -->
    <path d="
      M 178,176
      C 163,204 162,238 168,266
      C 172,282 183,294 202,297
      C 220,300 238,298 256,298
      C 274,298 292,300 310,297
      C 327,294 339,282 343,266
      C 349,238 348,204 333,176
      C 314,148 286,138 255,138
      C 224,138 197,148 178,176 Z"
      fill="url(#hairShortBackGrad)" stroke="{INK_HAIR_BROWN}" stroke-width="3.1"
      stroke-linejoin="round"/>
    <!-- Subtle short feathered nape tufts peeking behind jawline -->
    <path d="M 175,274 L 166,286 L 184,288 Z" fill="url(#hairShortBackGrad)" stroke="{INK_HAIR_BROWN}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M 336,274 L 345,286 L 327,288 Z" fill="url(#hairShortBackGrad)" stroke="{INK_HAIR_BROWN}" stroke-width="2.4" stroke-linejoin="round"/>
  </g>
"""

LAYER_HAIR_FRONT_03 = f"""
  <g id="layer-hair-front-03-short">
    <!-- Dynamic sporty layered unisex/male short hair (leaves ears visible!) -->
    <path d="
      M 255,109
      C 296,109 331,128 346,164
      C 355,187 354,213 347,232
      L 339,226
      C 339,240 335,253 329,261
      C 327,246 327,225 322,206
      C 317,214 309,219 301,219
      C 302,206 297,194 289,187
      C 282,204 269,215 254,218
      C 258,204 256,192 250,183
      C 242,199 231,210 218,215
      C 223,202 223,191 219,182
      C 209,197 198,208 187,214
      C 183,228 182,246 183,261
      C 176,253 172,240 171,226
      L 164,232
      C 157,213 156,187 166,164
      C 180,128 214,109 255,109 Z"
      fill="url(#hairShortMainGrad)" stroke="{INK_HAIR_BROWN}" stroke-width="3.3"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Playful tousled crown texture tufts -->
    <path d="M 229,113 C 222,102 232,96 244,102 C 239,106 237,110 238,113 Z"
      fill="#6F4C3C" stroke="{INK_HAIR_BROWN}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M 264,111 C 272,101 285,101 289,109 C 281,109 275,112 272,115 Z"
      fill="#6F4C3C" stroke="{INK_HAIR_BROWN}" stroke-width="2.4" stroke-linejoin="round"/>

    <!-- Crisp sporty directional shine band -->
    <path d="
      M 188,162
      C 205,144 228,137 256,137
      C 284,137 308,145 324,162
      C 312,157 300,160 289,154
      C 276,148 264,156 250,152
      C 237,149 224,158 212,154
      C 202,152 195,158 188,162 Z"
      fill="url(#hairShortShineGrad)"/>
    <ellipse cx="222" cy="147" rx="10" ry="3.2" fill="#FFF0E3" opacity="0.58" transform="rotate(-14 222 147)"/>
    <ellipse cx="288" cy="148" rx="9" ry="3.0" fill="#FFF0E3" opacity="0.54" transform="rotate(14 288 148)"/>

    <!-- Layered motion strand lines -->
    <path d="M 232,163 C 225,179 216,193 206,204" fill="none" stroke="#361E17" stroke-width="1.8" stroke-linecap="round" opacity="0.58"/>
    <path d="M 262,160 C 256,177 248,191 238,202" fill="none" stroke="#361E17" stroke-width="1.8" stroke-linecap="round" opacity="0.58"/>
    <path d="M 294,165 C 292,180 288,193 280,204" fill="none" stroke="#361E17" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    <path d="M 176,194 C 173,206 173,218 175,230" fill="none" stroke="#9C715D" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
    <path d="M 336,194 C 339,206 339,218 336,230" fill="none" stroke="#9C715D" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
  </g>
"""

# ===========================================================================
# HAIR 04: hair_back_04_ponytail.png (z20) + hair_front_04_ponytail.png (z60)
# ทรงมัดหางม้าสูงสดใส สีคาราเมลอุ่น (Lively high caramel ponytail sweeping left-back)
# ===========================================================================
LAYER_HAIR_BACK_04 = f"""
  <g id="layer-hair-back-04-ponytail">
    <!-- Sweeping bouncy high ponytail cascading gracefully to viewer's left-back (very readable in 3/4!) -->
    <path d="
      M 192,126
      C 162,95 119,106 108,144
      C 97,182 108,236 122,276
      C 130,298 144,315 158,318
      C 150,300 152,282 162,274
      C 162,292 172,304 185,304
      C 179,282 182,250 190,218
      C 196,192 204,164 206,142 Z"
      fill="url(#hairCaramelTailGrad)" stroke="{INK_HAIR_CARAMEL}" stroke-width="3.2"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Glossy sunlit ribbon streak along ponytail curve -->
    <path d="M 175,126 C 145,115 123,136 121,178 C 119,214 128,248 139,274"
      fill="none" stroke="#FFE9BA" stroke-width="5.5" stroke-linecap="round" opacity="0.58"/>
    <path d="M 155,148 C 138,166 135,204 146,248"
      fill="none" stroke="#7A401B" stroke-width="2.1" stroke-linecap="round" opacity="0.48"/>
    <path d="M 174,166 C 164,196 162,232 167,264"
      fill="none" stroke="#7A401B" stroke-width="1.9" stroke-linecap="round" opacity="0.42"/>

    <!-- Cute NU Orange-Cream Hair Scrunchie / Ribbon Bow tying the ponytail -->
    <g transform="translate(190, 127) rotate(-32)">
      <ellipse cx="0" cy="0" rx="14" ry="8.5" fill="url(#nuOrangeGrad)" stroke="{INK}" stroke-width="2.5"/>
      <ellipse cx="-2" cy="-2" rx="7" ry="2.8" fill="#FFE8C2" opacity="0.65"/>
      <!-- Ribbon tails fluttering -->
      <path d="M -8,5 L -22,22 L -13,21 L -4,8 Z" fill="#F58220" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 4,6 L 0,25 L 8,21 L 9,7 Z" fill="#FFAA47" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
    </g>

    <!-- Neat pulled-up back hair base behind head/nape -->
    <path d="
      M 182,174
      C 168,202 167,238 173,266
      C 178,284 198,296 256,296
      C 314,296 334,284 339,266
      C 345,238 343,202 330,174
      C 312,146 286,138 255,138
      C 224,138 198,146 182,174 Z"
      fill="url(#hairCaramelTailGrad)" stroke="{INK_HAIR_CARAMEL}" stroke-width="3.1"
      stroke-linejoin="round"/>
  </g>
"""

LAYER_HAIR_FRONT_04 = f"""
  <g id="layer-hair-front-04-ponytail">
    <!-- Sleek pulled-back caramel crown + cheerful bouncy parted bangs + curled cheek tendrils -->
    <path d="
      M 255,114
      C 311,114 348,148 350,203
      C 351,226 348,248 340,264
      C 338,274 334,284 326,288
      C 329,274 331,256 329,235
      C 327,216 323,202 318,193
      C 313,205 306,214 297,217
      C 299,204 296,192 290,183
      C 281,202 269,213 257,216
      C 261,201 259,188 253,179
      C 243,198 230,211 217,216
      C 221,203 220,192 215,184
      C 206,200 197,210 189,215
      C 185,228 183,246 184,264
      C 185,274 189,282 195,288
      C 185,287 174,278 170,263
      C 162,245 159,224 161,203
      C 163,148 200,114 255,114 Z"
      fill="url(#hairCaramelMainGrad)" stroke="{INK_HAIR_CARAMEL}" stroke-width="3.3"
      stroke-linejoin="round" stroke-linecap="round"/>

    <!-- Sunny caramel angel-ring highlight band -->
    <path d="
      M 188,167
      C 204,150 227,142 255,142
      C 284,142 307,150 323,167
      C 313,163 302,166 292,160
      C 280,153 268,162 255,159
      C 242,156 229,164 218,160
      C 208,156 198,164 188,167 Z"
      fill="url(#hairCaramelShineGrad)"/>
    <ellipse cx="221" cy="153" rx="11.5" ry="3.8" fill="#FFFBEA" opacity="0.72" transform="rotate(-14 221 153)"/>
    <ellipse cx="289" cy="153" rx="10.5" ry="3.6" fill="#FFFBEA" opacity="0.68" transform="rotate(14 289 153)"/>
    <circle cx="255" cy="150.5" r="3.2" fill="#FFFBEA" opacity="0.62"/>

    <!-- Delicate pulled-back crown strands -->
    <path d="M 222,126 C 210,136 200,148 194,160" fill="none" stroke="#85481F" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
    <path d="M 250,122 C 242,135 234,148 228,160" fill="none" stroke="#85481F" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
    <path d="M 284,125 C 292,136 300,148 306,160" fill="none" stroke="#85481F" stroke-width="1.6" stroke-linecap="round" opacity="0.42"/>
    <path d="M 228,174 C 221,188 214,200 207,209" fill="none" stroke="#7A411B" stroke-width="1.7" stroke-linecap="round" opacity="0.50"/>
    <path d="M 282,173 C 278,187 273,199 266,209" fill="none" stroke="#7A411B" stroke-width="1.7" stroke-linecap="round" opacity="0.50"/>

    <!-- Cheek-tendril golden sheen -->
    <path d="M 174,232 C 173,250 176,266 184,278" fill="none" stroke="#FFD69C" stroke-width="2.3" stroke-linecap="round" opacity="0.58"/>
    <path d="M 338,232 C 339,250 336,266 329,278" fill="none" stroke="#FFD69C" stroke-width="2.3" stroke-linecap="round" opacity="0.55"/>
  </g>
"""

# ===========================================================================
# FACE 02: face_02_wink.png (zIndex: 50)
# ใบหน้ายิ้มขี้เล่นขยิบตา (Playful LINE PLAY wink + star sparkle + happy grin)
# ===========================================================================
LAYER_FACE_02 = f"""
  <g id="layer-face-02-wink">
    <!-- === EXTRA ROSY CHEEK BLUSH + CUTE ANIME HASH LINES === -->
    <ellipse cx="198" cy="260" rx="22" ry="11.5" fill="url(#blushGrad)"/>
    <ellipse cx="316" cy="260" rx="20" ry="11" fill="url(#blushGrad)"/>
    <line x1="189" y1="262" x2="193" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    <line x1="196" y1="262" x2="200" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    <line x1="312" y1="262" x2="316" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    <line x1="319" y1="262" x2="323" y2="256" stroke="#FF7A9C" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>

    <!-- === LEFT EYE (OPEN SPARKLING LINE PLAY EYE, exact center 222, 238) === -->
    <g id="eye-left-wink">
      <ellipse cx="222" cy="238" rx="18.5" ry="20.5" fill="#FFFFFF"/>
      <path d="M 204,232 C 210,220 234,220 240,232 C 231,226 213,226 204,232 Z"
        fill="#E6D5DF" opacity="0.62"/>
      <ellipse cx="223" cy="239" rx="15" ry="17.5" fill="url(#irisGrad)" stroke="{INK}" stroke-width="2"/>
      <ellipse cx="223" cy="245.5" rx="11.8" ry="9.2" fill="url(#irisLowerGlow)"/>
      <ellipse cx="223" cy="238" rx="6.4" ry="8" fill="#28120F"/>
      <!-- Starlight catchlights -->
      <circle cx="216" cy="230" r="5.6" fill="#FFFFFF"/>
      <circle cx="230.5" cy="245.5" r="2.9" fill="#FFFFFF" opacity="0.96"/>
      <!-- Tiny 4-point star sparkle inside iris -->
      <path d="M 216.5,243 L 217.5,245.5 L 220,246.5 L 217.5,247.5 L 216.5,250 L 215.5,247.5 L 213,246.5 L 215.5,245.5 Z"
        fill="#FFF5CC"/>
      <!-- Plush curved eyelash -->
      <path d="
        M 199,233
        C 205,215 231,213 242,229
        C 235,222 212,221 203,234 Z"
        fill="{INK}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M 202,228 C 199,226 196,225 194,224" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 210,256 Q 223,260 234,256" fill="none" stroke="#BD847B" stroke-width="1.6" stroke-linecap="round"/>
    </g>

    <!-- === RIGHT EYE (CHEERFUL PLAYFUL CLOSED WINK, centered at 297, 238) === -->
    <g id="eye-right-wink">
      <!-- Happy curved wink arc -->
      <path d="
        M 280,239
        C 288,225 307,225 316,238
        C 307,231 289,231 280,239 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      <!-- Cute double outer wink lashes -->
      <path d="M 313,234 C 317,231 320,230 323,229" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 315,238 C 319,237 322,237 324,237" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>
      <!-- Soft happy cheek crease beneath wink -->
      <path d="M 287,246 Q 297,242 308,246" fill="none" stroke="#D19488" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
    </g>

    <!-- === EXPRESSIVE PLAYFUL EYEBROWS === -->
    <path d="M 208,205 Q 222,199 235,204"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>
    <path d="M 285,209 Q 298,205 309,211"
      fill="none" stroke="#724335" stroke-width="3" stroke-linecap="round"/>

    <!-- === TINY BUTTON NOSE === -->
    <ellipse cx="262" cy="254" rx="2.0" ry="1.3" fill="#D59582"/>

    <!-- === PLAYFUL CHEEKY ":3" OPEN SMILE === -->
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

# ===========================================================================
# FACE 03: face_03_focused.png (zIndex: 50)
# ใบหน้าตั้งใจติว/คูลๆ ยิ้มมุมปากเล็กน้อย (Calm, smart, focused senior vibe)
# ===========================================================================
LAYER_FACE_03 = f"""
  <g id="layer-face-03-focused">
    <!-- === SUBTLE WARM CHEEK TINT === -->
    <ellipse cx="199" cy="260" rx="17" ry="9" fill="url(#blushSoftGrad)"/>
    <ellipse cx="316" cy="260" rx="15" ry="8.5" fill="url(#blushSoftGrad)"/>

    <!-- === LEFT EYE (COOL FOCUSED ALMOND EYE, center 222, 239) === -->
    <g id="eye-left-focused">
      <path d="M 204,234 Q 222,223 240,234 C 240,250 232,256 222,256 C 211,256 204,249 204,234 Z"
        fill="#FFFFFF"/>
      <!-- Cool upper shadow -->
      <path d="M 204,234 Q 222,224 240,234 L 239,239 Q 222,232 205,239 Z"
        fill="#DDD0DC" opacity="0.68"/>
      <!-- Focused iris -->
      <ellipse cx="223" cy="241" rx="13.8" ry="14.2" fill="url(#irisFocusedGrad)" stroke="{INK}" stroke-width="2"/>
      <ellipse cx="223" cy="247" rx="10" ry="6.8" fill="url(#irisLowerGlow)" opacity="0.82"/>
      <ellipse cx="223" cy="240" rx="5.5" ry="6.5" fill="#23100E"/>
      <!-- Crisp calm catchlights -->
      <circle cx="217" cy="234.5" r="4.2" fill="#FFFFFF"/>
      <circle cx="229" cy="246.5" r="2.1" fill="#FFFFFF" opacity="0.90"/>
      <!-- Sleeker determined upper lid -->
      <path d="
        M 200,234
        C 208,223 231,222 242,232
        C 233,228 212,228 202,236 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
      <!-- Subtle double eyelid crease -->
      <path d="M 208,223 Q 223,218 237,224" fill="none" stroke="#C59082" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M 211,256 Q 223,259 234,255" fill="none" stroke="#BD847B" stroke-width="1.6" stroke-linecap="round"/>
    </g>

    <!-- === RIGHT EYE (COOL FOCUSED ALMOND EYE, center 297, 239) === -->
    <g id="eye-right-focused">
      <path d="M 281,234 Q 297,223 313,234 C 313,250 306,256 297,256 C 287,256 281,249 281,234 Z"
        fill="#FFFFFF"/>
      <path d="M 281,234 Q 297,224 313,234 L 312,239 Q 297,232 282,239 Z"
        fill="#DDD0DC" opacity="0.68"/>
      <ellipse cx="296" cy="241" rx="12.8" ry="14" fill="url(#irisFocusedGrad)" stroke="{INK}" stroke-width="2"/>
      <ellipse cx="296" cy="247" rx="9.2" ry="6.6" fill="url(#irisLowerGlow)" opacity="0.82"/>
      <ellipse cx="296" cy="240" rx="5.1" ry="6.3" fill="#23100E"/>
      <circle cx="290.5" cy="234.5" r="3.9" fill="#FFFFFF"/>
      <circle cx="301.5" cy="246.5" r="2.0" fill="#FFFFFF" opacity="0.90"/>
      <path d="
        M 279,232
        C 289,222 310,223 317,234
        C 309,228 289,228 279,232 Z"
        fill="{INK}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 283,224 Q 296,218 309,223" fill="none" stroke="#C59082" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M 286,255 Q 297,259 308,256" fill="none" stroke="#BD847B" stroke-width="1.6" stroke-linecap="round"/>
    </g>

    <!-- === COMPOSED STRAIGHT-COOL EYEBROWS === -->
    <path d="M 207,212 Q 222,211 237,215"
      fill="none" stroke="#643A2E" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 283,215 Q 297,211 311,212"
      fill="none" stroke="#643A2E" stroke-width="3.2" stroke-linecap="round"/>

    <!-- === TINY BUTTON NOSE === -->
    <ellipse cx="262" cy="254" rx="2.0" ry="1.3" fill="#D59582"/>

    <!-- === COOL CONFIDENT SIDE-SMILE (ยิ้มมุมปากเล็กน้อย) === -->
    <path d="M 251,269 Q 262,272 272,265"
      fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M 270,264 Q 272.5,264.5 273.5,266"
      fill="none" stroke="#D59082" stroke-width="1.4" stroke-linecap="round"/>
  </g>
"""

# ===========================================================================
# ACCESSORY 02: acc_02_glasses.png (zIndex: 70)
# แว่นตากลมกรอบน้ำตาลอุ่นสายติว (Centered precisely on eyes 222,238 & 297,238)
# ===========================================================================
LAYER_ACC_02 = f"""
  <g id="layer-acc-02-glasses">
    <!-- Temple arms tucking cleanly toward ears -->
    <path d="M 196,236 L 176,232" stroke="{INK}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M 196,236 L 176,232" stroke="#854E35" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 321,236 L 336,233" stroke="{INK}" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M 321,236 L 336,233" stroke="#854E35" stroke-width="2" stroke-linecap="round"/>

    <!-- Subtle warm nose bridge (curved gold-brown) -->
    <path d="M 247,238 Q 260,231 273,238" fill="none" stroke="{INK}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M 247,238 Q 260,231 273,238" fill="none" stroke="#E5A84B" stroke-width="2.3" stroke-linecap="round"/>

    <!-- === LEFT LENS (center 221, 240 — frames left eye cleanly below eyebrow!) === -->
    <ellipse cx="221" cy="240" rx="25" ry="21.5" fill="#FFFDF8" fill-opacity="0.18"/>
    <!-- Delicate diagonal glass glare -->
    <path d="M 205,231 L 214,223" stroke="#FFFFFF" stroke-width="3.0" stroke-linecap="round" opacity="0.60"/>
    <path d="M 207,237 L 219,226" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.44"/>
    <!-- Warm brown rounded frame -->
    <ellipse cx="221" cy="240" rx="25" ry="21.5" fill="none" stroke="{INK}" stroke-width="5.8"/>
    <ellipse cx="221" cy="240" rx="25" ry="21.5" fill="none" stroke="url(#glassesFrameGrad)" stroke-width="3.4"/>
    <!-- Tiny golden frame hinge dot -->
    <circle cx="198" cy="236.5" r="2.0" fill="#F8BC36" stroke="{INK}" stroke-width="0.9"/>

    <!-- === RIGHT LENS (center 297, 240 — 3/4 slightly narrower!) === -->
    <ellipse cx="297" cy="240" rx="23.5" ry="21" fill="#FFFDF8" fill-opacity="0.18"/>
    <path d="M 282,231 L 291,223" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" opacity="0.60"/>
    <path d="M 284,237 L 296,226" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity="0.44"/>
    <ellipse cx="297" cy="240" rx="23.5" ry="21" fill="none" stroke="{INK}" stroke-width="5.8"/>
    <ellipse cx="297" cy="240" rx="23.5" ry="21" fill="none" stroke="url(#glassesFrameGrad)" stroke-width="3.4"/>
    <circle cx="319" cy="236.5" r="1.9" fill="#F8BC36" stroke="{INK}" stroke-width="0.9"/>
  </g>
"""

# ===========================================================================
# ACCESSORY 03: acc_03_headphones.png (zIndex: 70)
# หูฟังครอบหูพาสเทลส้ม-ครีม (NU Pastel Orange-Cream Over-Ear Headphones,
# fits cleanly over all 4 hairstyles!)
# ===========================================================================
LAYER_ACC_03 = f"""
  <g id="layer-acc-03-headphones">
    <!-- === OVER-HEAD ARCH BAND (hugs crown at y=95..195, fits every hairstyle incl. sporty tufts!) === -->
    <!-- Soft inner cream cushion -->
    <path d="
      M 157,216
      C 155,144 194,100 256,100
      C 318,100 356,144 354,216
      C 349,153 314,113 256,113
      C 198,113 162,153 157,216 Z"
      fill="url(#hpCreamGrad)" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Outer glossy NU orange shell band -->
    <path d="
      M 155,214
      C 151,138 191,95 256,95
      C 321,95 360,138 356,214
      C 353,149 316,106 256,106
      C 196,106 158,149 155,214 Z"
      fill="url(#hpBandGrad)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Band glossy specular streak -->
    <path d="M 197,110 Q 256,93 315,110" fill="none" stroke="#FFF2D6" stroke-width="2.6" stroke-linecap="round" opacity="0.78"/>

    <!-- Metallic silver adjustment sliders -->
    <rect x="150" y="204" width="11" height="14" rx="3" fill="url(#metalSilverGrad)" stroke="{INK}" stroke-width="2.1"/>
    <rect x="350" y="204" width="11" height="14" rx="3" fill="url(#metalSilverGrad)" stroke="{INK}" stroke-width="2.1"/>

    <!-- === LEFT PLUSH EAR CUP (viewer's left — fuller in 3/4, over left ear 161, 242) === -->
    <!-- Soft cream inner ear cushion -->
    <ellipse cx="166" cy="242" rx="10" ry="25" fill="url(#hpCreamGrad)" stroke="{INK}" stroke-width="2.6"/>
    <!-- Outer rounded NU orange cup -->
    <ellipse cx="155" cy="242" rx="13.5" ry="26" fill="url(#hpBandGrad)" stroke="{INK}" stroke-width="3"/>
    <!-- Cream decorative accent ring + shine -->
    <ellipse cx="153" cy="242" rx="7.5" ry="15.5" fill="#FFF7EB" stroke="{INK}" stroke-width="1.8"/>
    <circle cx="153" cy="242" r="4.2" fill="#F58220"/>
    <ellipse cx="150.5" cy="231" rx="2.6" ry="5.5" fill="#FFFFFF" opacity="0.65" transform="rotate(-10 150.5 231)"/>

    <!-- === RIGHT PLUSH EAR CUP (viewer's right — slightly narrower in 3/4, over right ear 348, 242) === -->
    <ellipse cx="344" cy="242" rx="9" ry="24.5" fill="url(#hpCreamGrad)" stroke="{INK}" stroke-width="2.6"/>
    <ellipse cx="354" cy="242" rx="12" ry="25.5" fill="url(#hpBandGrad)" stroke="{INK}" stroke-width="3"/>
    <ellipse cx="356" cy="242" rx="6.5" ry="14.5" fill="#FFF7EB" stroke="{INK}" stroke-width="1.8"/>
    <circle cx="356" cy="242" r="3.8" fill="#F58220"/>
    <ellipse cx="358" cy="231" rx="2.2" ry="5" fill="#FFFFFF" opacity="0.60" transform="rotate(10 358 231)"/>
  </g>
"""

# ===========================================================================
# ACCESSORY 04: acc_04_thai_tea_cup.png (zIndex: 70)
# แก้วชาเย็นคาเฟ่ท่าโพธิ์พร้อมหลอด (Held naturally in viewer's left hand at 208, 362!)
# ===========================================================================
LAYER_ACC_04 = f"""
  <g id="layer-acc-04-thai-tea-cup">
    <!-- Tilted cute iced Thai tea café cup held neatly in left hand (208, 362) -->
    <g transform="translate(200, 357) rotate(-10)">
      <!-- Striped pastel-orange & cream bent café straw -->
      <path d="M 3,-24 L 6,-44 L -3,-51" fill="none" stroke="{INK}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 3,-24 L 6,-44 L -3,-51" fill="none" stroke="#FFFBF5" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 4,-30 L 5.5,-38 M 2,-47 L -1,-49.5" fill="none" stroke="#F58220" stroke-width="3.2" stroke-linecap="round"/>

      <!-- Clear tapered plastic cup silhouette -->
      <path d="M -16,-15 L 16,-15 L 11.5,24 C 11,27 6,29 0,29 C -6,29 -11,27 -11.5,24 Z"
        fill="#FFF7EE" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>

      <!-- Rich Thai Tea orange-amber liquid inside cup -->
      <path d="M -14.5,-10 L 14.5,-10 L 10.5,23 C 10,25.5 5.5,27 0,27 C -5.5,27 -10,25.5 -10.5,23 Z"
        fill="url(#thaiTeaGrad)"/>

      <!-- Creamy milk foam swirl layer on top -->
      <path d="M -14.8,-11 Q -7,-6 0,-10 Q 7,-13 14.8,-10 L 15,-14 L -15,-14 Z"
        fill="#FFF8EC"/>

      <!-- Cute translucent ice cubes floating near top -->
      <rect x="-10" y="-9" width="7.5" height="7" rx="1.6" fill="#FFE7C7" opacity="0.62" transform="rotate(-12 -6 -5)"/>
      <rect x="2" y="-8" width="7.5" height="7" rx="1.6" fill="#FFE7C7" opacity="0.58" transform="rotate(14 6 -4)"/>

      <!-- Warm kraft cardboard café cup sleeve -->
      <path d="M -14.6,-1 L 14.6,-1 L 13,15 L -13,15 Z"
        fill="url(#kraftSleeveGrad)" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>
      <!-- Cute stamped NU Tha Pho Café heart-leaf badge on sleeve -->
      <circle cx="0" cy="7" r="5.5" fill="#FFF8EC" stroke="#A16E44" stroke-width="1.2"/>
      <path d="M 0,10 C -4,7.5 -4.5,4.2 -2.2,4 C -1,3.9 0,5 0,5 C 0,5 1,3.9 2.2,4 C 4.5,4.2 4,7.5 0,10 Z"
        fill="#F58220"/>

      <!-- Domed clear plastic café lid -->
      <path d="M -17.5,-14 C -17,-26 -8,-30 0,-30 C 8,-30 17,-26 17.5,-14 Z"
        fill="#FFFFFF" fill-opacity="0.55" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <!-- Lid rim -->
      <rect x="-18.5" y="-16" width="37" height="4.8" rx="2.4"
        fill="#FFFDF9" stroke="{INK}" stroke-width="2.2"/>
      <!-- Glossy plastic highlights -->
      <path d="M -11,-22 Q -6,-26 -1,-26" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.88"/>
      <path d="M -11,17 L -9,23" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
    </g>

    <!-- Cute Chibi fingers gripping the inner-right edge of the cup sleeve so it sits naturally IN the left hand -->
    <ellipse cx="212" cy="360" rx="5.8" ry="4.5" fill="url(#skinHandGrad)" stroke="{INK}" stroke-width="2.3" transform="rotate(-12 212 360)"/>
    <ellipse cx="211" cy="367" rx="5.2" ry="4.0" fill="url(#skinHandGrad)" stroke="{INK}" stroke-width="2.2" transform="rotate(-10 211 367)"/>
  </g>
"""


NEW_LAYERS = [
    # Outfits (3)
    {
        "id": "outfit_03_med_coat",
        "label": "เสื้อกาวน์แพทย์/วิทย์สุขภาพ มน. (NU Medical Coat)",
        "category": "outfit",
        "zIndex": 40,
        "file": "outfit_03_med_coat.png",
        "svg": LAYER_OUTFIT_03,
    },
    {
        "id": "outfit_04_nu_hoodie",
        "label": "เสื้อฮู้ดดี้สตรีท มน. (NU Street Hoodie)",
        "category": "outfit",
        "zIndex": 40,
        "file": "outfit_04_nu_hoodie.png",
        "svg": LAYER_OUTFIT_04,
    },
    {
        "id": "outfit_05_cafe_casual",
        "label": "ชุดลำลองสายคาเฟ่ท่าโพธิ์ (Tha Pho Cafe Casual)",
        "category": "outfit",
        "zIndex": 40,
        "file": "outfit_05_cafe_casual.png",
        "svg": LAYER_OUTFIT_05,
    },
    # Hairstyles (3 pairs = 6)
    {
        "id": "hair_back_02_bob",
        "label": "ผมด้านหลัง ทรงบ๊อบสั้นน่ารัก (สีดำน้ำตาลนุ่ม)",
        "category": "hair_back",
        "zIndex": 20,
        "file": "hair_back_02_bob.png",
        "svg": LAYER_HAIR_BACK_02,
    },
    {
        "id": "hair_front_02_bob",
        "label": "ผมหน้าม้า ทรงบ๊อบสั้นน่ารัก + กิ๊บติดผม",
        "category": "hair_front",
        "zIndex": 60,
        "file": "hair_front_02_bob.png",
        "svg": LAYER_HAIR_FRONT_02,
    },
    {
        "id": "hair_back_03_short",
        "label": "ผมด้านหลัง ทรงสั้นสปอร์ต (สีน้ำตาลเข้ม)",
        "category": "hair_back",
        "zIndex": 20,
        "file": "hair_back_03_short.png",
        "svg": LAYER_HAIR_BACK_03,
    },
    {
        "id": "hair_front_03_short",
        "label": "ผมหน้า ทรงสั้นเท่สปอร์ต (ยูนิเซ็กซ์)",
        "category": "hair_front",
        "zIndex": 60,
        "file": "hair_front_03_short.png",
        "svg": LAYER_HAIR_FRONT_03,
    },
    {
        "id": "hair_back_04_ponytail",
        "label": "ผมด้านหลัง ทรงมัดหางม้าสูง (สีคาราเมลอุ่น)",
        "category": "hair_back",
        "zIndex": 20,
        "file": "hair_back_04_ponytail.png",
        "svg": LAYER_HAIR_BACK_04,
    },
    {
        "id": "hair_front_04_ponytail",
        "label": "ผมหน้า ทรงมัดหางม้าสูงสดใส (สีคาราเมลอุ่น)",
        "category": "hair_front",
        "zIndex": 60,
        "file": "hair_front_04_ponytail.png",
        "svg": LAYER_HAIR_FRONT_04,
    },
    # Faces (2)
    {
        "id": "face_02_wink",
        "label": "ใบหน้ายิ้มขี้เล่นขยิบตา (Playful Wink)",
        "category": "face",
        "zIndex": 50,
        "file": "face_02_wink.png",
        "svg": LAYER_FACE_02,
    },
    {
        "id": "face_03_focused",
        "label": "ใบหน้าตั้งใจติว/คูลๆ ยิ้มมุมปาก (Focused Cool)",
        "category": "face",
        "zIndex": 50,
        "file": "face_03_focused.png",
        "svg": LAYER_FACE_03,
    },
    # Accessories / Handhelds (3)
    {
        "id": "acc_02_glasses",
        "label": "แว่นตากลมกรอบน้ำตาลอุ่นสายติว (Study Glasses)",
        "category": "accessory",
        "zIndex": 70,
        "file": "acc_02_glasses.png",
        "svg": LAYER_ACC_02,
    },
    {
        "id": "acc_03_headphones",
        "label": "หูฟังครอบหูพาสเทลส้ม-ครีม (NU Headphones)",
        "category": "accessory",
        "zIndex": 70,
        "file": "acc_03_headphones.png",
        "svg": LAYER_ACC_03,
    },
    {
        "id": "acc_04_thai_tea_cup",
        "label": "แก้วชาเย็นคาเฟ่ท่าโพธิ์พร้อมหลอด (Tha Pho Thai Tea)",
        "category": "accessory",
        "zIndex": 70,
        "file": "acc_04_thai_tea_cup.png",
        "svg": LAYER_ACC_04,
    },
]

NEW_PRESETS = [
    {
        "id": "preset_03_med_health",
        "label": "สายวิทย์สุขภาพ/แพทย์ มน. (NU Med & Health)",
        "preview": "preview_composite_03.png",
        "layers": [
            "shadow",
            "hair_back_02_bob",
            "body_base",
            "outfit_03_med_coat",
            "face_03_focused",
            "hair_front_02_bob",
            "acc_02_glasses",
        ],
    },
    {
        "id": "preset_04_nu_hoodie",
        "label": "สายสตรีทฮู้ดดี้ มน. (NU Street Hoodie)",
        "preview": "preview_composite_04.png",
        "layers": [
            "shadow",
            "hair_back_03_short",
            "body_base",
            "outfit_04_nu_hoodie",
            "face_02_wink",
            "hair_front_03_short",
            "acc_03_headphones",
        ],
    },
    {
        "id": "preset_05_cafe_casual",
        "label": "สายคาเฟ่ท่าโพธิ์ชิลๆ (Tha Pho Cafe Casual)",
        "preview": "preview_composite_05.png",
        "layers": [
            "shadow",
            "hair_back_04_ponytail",
            "body_base",
            "outfit_05_cafe_casual",
            "face_01_happy",
            "hair_front_04_ponytail",
            "acc_04_thai_tea_cup",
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
    img.save(png_path, "PNG", optimize=True)


def load_layer_image(filename: str) -> Image.Image:
    p_new = OUT_DIR / filename
    if p_new.exists():
        return Image.open(p_new).convert("RGBA")
    p_base = BASE_DIR / filename
    if p_base.exists():
        return Image.open(p_base).convert("RGBA")
    raise FileNotFoundError(f"Layer file not found: {filename}")


def composite_layers(layer_ids, all_layers_map):
    ordered = sorted([all_layers_map[lid] for lid in layer_ids], key=lambda x: x["zIndex"])
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for l in ordered:
        part = load_layer_image(l["file"])
        canvas = Image.alpha_composite(canvas, part)
    return canvas


def build_preview_grid(all_layers_map, all_presets):
    """
    Build a high-clarity comprehensive QA grid (preview_expansion_grid.png):
      - Row 1 (5 tiles @ 320x320): All 5 Presets on warm cream bg + anchor crosshair
      - Row 2 (5 tiles @ 320x320): All 5 Presets on dark #141B29 bg (halo check!)
      - Row 3 (5 tiles @ 320x320): Cross-compatibility mix-and-match combos on light bg
        (e.g., short hair + uniform + glasses; ponytail + workshop + headphones;
         bob + hoodie + thai tea; original hair + med coat + wink; short hair + cafe + focused + glasses + tea)
      - Row 4 & 5 (7 tiles/row @ 228x228): All 14 individual new layers on dark #141B29 bg
    """
    TILE = 320
    COLS = 5
    GRID_W = TILE * COLS  # 1600
    IND_COLS = 7
    IND_TILE = GRID_W // IND_COLS  # 228 (7*228 = 1596)
    HEADER_H = 38
    ROW_TITLE_H = 28

    total_h = (
        HEADER_H
        + ROW_TITLE_H + TILE
        + ROW_TITLE_H + TILE
        + ROW_TITLE_H + TILE
        + ROW_TITLE_H + IND_TILE * 2
        + 16
    )

    sheet = Image.new("RGBA", (GRID_W, total_h), (24, 30, 44, 255))
    draw = ImageDraw.Draw(sheet)

    # Top header banner
    draw.rectangle([0, 0, GRID_W, HEADER_H], fill=(38, 46, 66, 255))
    draw.text(
        (16, 12),
        "NU CONNECT Avatar Expansion v2 - 5 Presets (Light & Dark #141B29), Mix-and-Match & 14 Individual Layers (512x512, Anchor 256,448)",
        fill=(255, 244, 232, 255),
    )

    y_cursor = HEADER_H

    # Helper to draw a preset tile
    def draw_avatar_tile(comp_512: Image.Image, bg_color, label: str, show_anchor: bool):
        tile = Image.new("RGBA", (TILE, TILE), bg_color)
        td = ImageDraw.Draw(tile)
        if show_anchor:
            ax = int(round(ANCHOR_X * TILE / W))
            ay = int(round(ANCHOR_Y * TILE / H))
            td.line([(ax, 0), (ax, TILE)], fill=(245, 130, 32, 90), width=1)
            td.line([(0, ay), (TILE, ay)], fill=(245, 130, 32, 130), width=1)
        resized = comp_512.resize((TILE, TILE), Image.LANCZOS)
        tile = Image.alpha_composite(tile, resized)
        td = ImageDraw.Draw(tile)
        if show_anchor:
            ax = int(round(ANCHOR_X * TILE / W))
            ay = int(round(ANCHOR_Y * TILE / H))
            td.ellipse([ax - 3, ay - 3, ax + 3, ay + 3], fill=(245, 55, 55, 230))
        border_col = (210, 198, 188, 255) if bg_color[0] > 100 else (56, 68, 92, 255)
        txt_col = (77, 47, 42, 255) if bg_color[0] > 100 else (238, 242, 250, 255)
        td.rectangle([0, 0, TILE - 1, TILE - 1], outline=border_col, width=1)
        td.text((10, 8), label, fill=txt_col)
        return tile

    # --- ROW 1: 5 Presets on Warm Cream ---
    draw.rectangle([0, y_cursor, GRID_W, y_cursor + ROW_TITLE_H], fill=(246, 238, 228, 255))
    draw.text((14, y_cursor + 7), "ROW 1: All 5 Presets on Warm Cream BG + Anchor (256, 448) Crosshair", fill=(77, 47, 42, 255))
    y_cursor += ROW_TITLE_H

    preset_composites = []
    for i, preset in enumerate(all_presets):
        comp = composite_layers(preset["layers"], all_layers_map)
        preset_composites.append((preset, comp))
        tile = draw_avatar_tile(comp, (255, 249, 240, 255), f"P{i+1}: {preset['id']}", True)
        sheet.paste(tile, (i * TILE, y_cursor))
    y_cursor += TILE

    # --- ROW 2: 5 Presets on Dark #141B29 (Halo Check) ---
    draw.rectangle([0, y_cursor, GRID_W, y_cursor + ROW_TITLE_H], fill=(16, 22, 34, 255))
    draw.text((14, y_cursor + 7), "ROW 2: Halo Verification - All 5 Presets on Dark #141B29 Background (Must show ZERO white halo)", fill=(255, 210, 150, 255))
    y_cursor += ROW_TITLE_H

    for i, (preset, comp) in enumerate(preset_composites):
        tile = draw_avatar_tile(comp, (20, 27, 41, 255), f"Dark #141B29 | P{i+1}", False)
        sheet.paste(tile, (i * TILE, y_cursor))
    y_cursor += TILE

    # --- ROW 3: Cross-Compatibility Mix-and-Match Stress Tests ---
    draw.rectangle([0, y_cursor, GRID_W, y_cursor + ROW_TITLE_H], fill=(238, 244, 250, 255))
    draw.text((14, y_cursor + 7), "ROW 3: Cross-Layer Compatibility Mix-and-Match (Hairs x Faces x Outfits x Accessories on body_base.png)", fill=(45, 58, 78, 255))
    y_cursor += ROW_TITLE_H

    combos = [
        (
            "Short + Uniform + Glasses + Wink",
            ["shadow", "hair_back_03_short", "body_base", "outfit_01_nu_uniform", "face_02_wink", "hair_front_03_short", "acc_02_glasses"],
        ),
        (
            "Ponytail + Workshop + Headphones",
            ["shadow", "hair_back_04_ponytail", "body_base", "outfit_02_eng_workshop", "face_03_focused", "hair_front_04_ponytail", "acc_03_headphones"],
        ),
        (
            "Bob + Hoodie + Thai Tea + Happy",
            ["shadow", "hair_back_02_bob", "body_base", "outfit_04_nu_hoodie", "face_01_happy", "hair_front_02_bob", "acc_04_thai_tea_cup"],
        ),
        (
            "Hair01 + Med Coat + Wink + CatEar",
            ["shadow", "hair_back_01", "body_base", "outfit_03_med_coat", "face_02_wink", "hair_front_01", "acc_01_nu_cap_or_cat"],
        ),
        (
            "Short + Cafe + Glasses + Tea",
            ["shadow", "hair_back_03_short", "body_base", "outfit_05_cafe_casual", "face_03_focused", "hair_front_03_short", "acc_02_glasses", "acc_04_thai_tea_cup"],
        ),
    ]
    for i, (label, lids) in enumerate(combos):
        comp = composite_layers(lids, all_layers_map)
        tile = draw_avatar_tile(comp, (245, 249, 253, 255), label, False)
        sheet.paste(tile, (i * TILE, y_cursor))
    y_cursor += TILE

    # --- ROW 4 & 5: All 14 New Layers Individually on Dark #141B29 ---
    draw.rectangle([0, y_cursor, GRID_W, y_cursor + ROW_TITLE_H], fill=(16, 22, 34, 255))
    draw.text((14, y_cursor + 7), "ROW 4-5: All 14 New Individual PNG Layers on Dark #141B29 Background (Transparency & Edge Check)", fill=(165, 228, 212, 255))
    y_cursor += ROW_TITLE_H

    x_offset = (GRID_W - IND_COLS * IND_TILE) // 2
    for idx, layer in enumerate(NEW_LAYERS):
        r = idx // IND_COLS
        c = idx % IND_COLS
        tile = Image.new("RGBA", (IND_TILE, IND_TILE), (20, 27, 41, 255))
        part = load_layer_image(layer["file"]).resize((IND_TILE, IND_TILE), Image.LANCZOS)
        tile = Image.alpha_composite(tile, part)
        td = ImageDraw.Draw(tile)
        td.rectangle([0, 0, IND_TILE - 1, IND_TILE - 1], outline=(52, 64, 88, 255), width=1)
        td.text((6, 6), f"z{layer['zIndex']} {layer['id']}", fill=(224, 232, 245, 255))
        sheet.paste(tile, (x_offset + c * IND_TILE, y_cursor + r * IND_TILE))

    out_grid = OUT_DIR / "preview_expansion_grid.png"
    sheet.save(out_grid, "PNG", optimize=True)
    return out_grid


def verify_all(all_layers_map):
    print("=== EXPANSION QA VERIFICATION ===")
    total_new_bytes = 0
    for layer in NEW_LAYERS:
        p = OUT_DIR / layer["file"]
        img = Image.open(p)
        alpha = img.getchannel("A")
        amin, amax = alpha.getextrema()
        bbox = img.getbbox()
        assert img.size == (W, H), f"Size mismatch {p}: {img.size}"
        assert img.mode == "RGBA", f"Mode mismatch {p}: {img.mode}"
        assert amin == 0 and amax > 0, f"Alpha invalid {p}: {(amin, amax)}"
        # 4 corners must be transparent
        for cx, cy in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
            assert img.getpixel((cx, cy))[3] == 0, f"Corner not transparent in {p}"
        # Clipped edge pixel check (no opaque pixels touching 512x512 canvas border)
        clipped = 0
        for x in range(W):
            if img.getpixel((x, 0))[3] > 0 or img.getpixel((x, H - 1))[3] > 0:
                clipped += 1
        for y in range(H):
            if img.getpixel((0, y))[3] > 0 or img.getpixel((W - 1, y))[3] > 0:
                clipped += 1
        assert clipped == 0, f"Clipped border pixels in {p}: {clipped}"

        # Halo check: count outer silhouette fringe pixels (adjacent to alpha==0)
        # that are suspiciously bright-white (R>240, G>240, B>240, alpha 20..180)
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

        size_b = p.stat().st_size
        total_new_bytes += size_b
        print(
            f"OK {layer['file']:28s} | {img.size} {img.mode} | "
            f"bbox={str(bbox):22s} | clipped={clipped} | bright_fringe={bright_fringe:2d} | {size_b:6d} B"
        )

    print(f"Total 14 new layer PNG bytes: {total_new_bytes:,} B ({total_new_bytes/1024:.1f} KB)")

    # Foot coverage + undergarment torso coverage checks against body_base.png
    body = Image.open(BASE_DIR / "body_base.png").convert("RGBA")
    for outfit_id in ["outfit_03_med_coat", "outfit_04_nu_hoodie", "outfit_05_cafe_casual"]:
        outfit = Image.open(OUT_DIR / f"{outfit_id}.png").convert("RGBA")
        exposed_feet = 0
        for y in range(436, 450):
            for x in range(200, 312):
                if body.getpixel((x, y))[3] > 128 and outfit.getpixel((x, y))[3] < 128:
                    exposed_feet += 1
        exposed_torso = 0
        for y in range(308, 384):
            for x in range(228, 285):
                if body.getpixel((x, y))[3] > 128 and outfit.getpixel((x, y))[3] < 128:
                    exposed_torso += 1
        print(
            f"COVERAGE CHECK ({outfit_id:22s}): "
            f"exposed_feet_below_y436={exposed_feet} | exposed_torso={exposed_torso}"
        )


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SRC_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Load original v1 catalog (read-only!)
    v1_catalog = json.loads((BASE_DIR / "avatar-catalog.json").read_text(encoding="utf-8"))

    # 2. Write SVG & render all 14 new PNG layers
    for layer in NEW_LAYERS:
        svg_path = SRC_DIR / f"{layer['id']}.svg"
        png_path = OUT_DIR / layer["file"]
        svg_path.write_text(wrap_svg(layer["svg"]), encoding="utf-8")
        render_svg_to_png(svg_path, png_path)

    # 3. Combine v1 (8 layers) + v2 (14 layers) = 22 layers
    combined_layers = list(v1_catalog["layers"]) + [
        {
            "id": l["id"],
            "label": l["label"],
            "category": l["category"],
            "zIndex": l["zIndex"],
            "file": l["file"],
        }
        for l in NEW_LAYERS
    ]
    combined_layers.sort(key=lambda x: (x["zIndex"], x["id"]))
    assert len(combined_layers) == 22, f"Expected 22 layers, got {len(combined_layers)}"

    all_layers_map = {l["id"]: l for l in combined_layers}

    combined_presets = list(v1_catalog["presets"]) + NEW_PRESETS
    assert len(combined_presets) == 5, f"Expected 5 presets, got {len(combined_presets)}"

    # 4. Generate preview_composite_03..05.png for the 3 new presets
    for preset in NEW_PRESETS:
        comp = composite_layers(preset["layers"], all_layers_map)
        comp.save(OUT_DIR / preset["preview"], "PNG", optimize=True)

    # 5. Write avatar-catalog-v2.json
    v2_catalog = {
        "name": "NU CONNECT Chibi Avatar Catalog v2",
        "version": "2.0.0",
        "style": v1_catalog["style"],
        "canvas": v1_catalog["canvas"],
        "anchor": v1_catalog["anchor"],
        "layers": combined_layers,
        "presets": combined_presets,
    }
    (OUT_DIR / "avatar-catalog-v2.json").write_text(
        json.dumps(v2_catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # 6. Build preview_expansion_grid.png
    grid_path = build_preview_grid(all_layers_map, combined_presets)
    print(f"Saved preview grid: {grid_path} ({grid_path.stat().st_size:,} B)")

    # 7. Run pixel QA checks
    verify_all(all_layers_map)


if __name__ == "__main__":
    main()
