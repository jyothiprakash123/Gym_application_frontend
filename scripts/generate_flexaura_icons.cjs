const fs = require('fs');
const path = require('path');

// =========================================================================
// FLEXAURA PREMIUM BRAND VECTOR DEFINITIONS
// Crafted to match the reference brand sheet (dark luxury squircle + neon flexing F + wordmark)
// =========================================================================

// The core flexing athlete + dynamic F geometry:
// Precision bezier curves for:
// 1. Top aerodynamic sweeping wing
// 2. Middle dynamic wing
// 3. Lower athletic blade
// 4. Muscular athlete silhouette in bicep flex pose
function getFlexAuraMarkGroup(silhouetteColor = 'url(#flexaura-sil-grad)') {
  return `
    <!-- Top Sweeping Wing of the F -->
    <path d="
      M 190 120
      C 220 102, 268 94, 320 94
      L 412 94
      C 422 94, 426 102, 420 110
      L 378 164
      C 374 170, 366 174, 356 174
      L 272 174
      C 256 174, 244 166, 236 154
      C 224 140, 210 128, 190 120 Z
    " fill="url(#flexaura-neon-grad)" />

    <!-- Middle Dynamic Wing of the F -->
    <path d="
      M 246 222
      L 366 222
      C 376 222, 380 230, 374 238
      L 348 274
      C 344 280, 336 284, 326 284
      L 230 284
      C 238 266, 243 244, 246 222 Z
    " fill="url(#flexaura-neon-grad)" />

    <!-- Left Aerodynamic Sweeping Blade & Lower Stem of the F -->
    <path d="
      M 190 120
      C 170 138, 146 176, 130 226
      C 112 282, 102 328, 110 334
      C 118 340, 132 322, 148 300
      C 160 284, 168 260, 174 240
      C 170 266, 174 298, 188 326
      C 198 346, 192 374, 178 412
      L 156 450
      C 152 457, 158 462, 164 454
      C 188 424, 222 368, 234 314
      L 230 284
      C 222 294, 212 306, 200 314
      C 190 300, 184 280, 182 256
      C 180 216, 196 172, 216 146
      C 208 136, 198 126, 190 120 Z
    " fill="url(#flexaura-neon-grad)" />

    <!-- Muscular Athlete in Bicep Flex Pose (Silhouette) -->
    <g fill="${silhouetteColor}">
      <!-- Athletic Head Profile facing right -->
      <path d="
        M 246 166
        C 252 166, 258 170, 260 176
        C 262 182, 258 188, 254 192
        C 258 196, 262 204, 262 214
        L 242 214
        C 242 206, 244 198, 246 192
        C 242 188, 240 182, 242 176
        C 243 170, 244 166, 246 166 Z
      " />
      <circle cx="250" cy="178" r="14" />

      <!-- Muscular Flexing Left Arm & Peaked Bicep -->
      <path d="
        M 204 220
        C 192 220, 178 230, 172 242
        C 166 254, 174 260, 186 254
        C 198 248, 208 236, 214 224 Z
      " />
      <path d="
        M 186 254
        C 188 240, 196 224, 206 202
        C 214 186, 226 174, 234 174
        C 240 174, 242 182, 236 192
        C 230 206, 218 222, 210 236
        C 202 248, 194 252, 186 254 Z
      " />
      <!-- Clenched Fist at Apex -->
      <circle cx="230" cy="178" r="8" />

      <!-- Broad V-Taper Lats, Torso, and Pectoral Junction -->
      <path d="
        M 242 214
        C 248 224, 250 236, 250 248
        C 244 262, 234 274, 224 284
        C 230 268, 236 244, 238 226
        L 242 214 Z
      " />
    </g>
  `;
}

// Generates the Luxury Squircle App Icon / Favicon (512x512)
function generateAppIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <!-- Deep Luxury Midnight Radial Gradient -->
    <radialGradient id="flexaura-dark-bg" cx="50%" cy="26%" r="85%">
      <stop offset="0%" stop-color="#0f1b3a" />
      <stop offset="55%" stop-color="#070c1e" />
      <stop offset="100%" stop-color="#03050d" />
    </radialGradient>

    <!-- Ambient 3D Bottom Neon Glow -->
    <radialGradient id="flexaura-glow-bg" cx="50%" cy="92%" r="65%">
      <stop offset="0%" stop-color="#0066ff" stop-opacity="0.42" />
      <stop offset="50%" stop-color="#0038b8" stop-opacity="0.16" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>

    <!-- Electric Neon Cyan to Vivid Azure Blue Gradient -->
    <linearGradient id="flexaura-neon-grad" x1="12%" y1="10%" x2="88%" y2="90%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="26%" stop-color="#00D2FF" />
      <stop offset="65%" stop-color="#0072FF" />
      <stop offset="100%" stop-color="#003ce0" />
    </linearGradient>

    <!-- Dark Silhouette Color Gradient -->
    <linearGradient id="flexaura-sil-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b142b" />
      <stop offset="100%" stop-color="#050914" />
    </linearGradient>

    <!-- Drop Shadow / Glow for standard luxury finish -->
    <filter id="flexaura-emblem-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="16" flood-color="#0072ff" flood-opacity="0.32" />
    </filter>
  </defs>

  <!-- 1. Luxury Dark Squircle Base (Apple smooth curvature) -->
  <rect width="512" height="512" rx="114" fill="url(#flexaura-dark-bg)" />
  <rect width="512" height="512" rx="114" fill="url(#flexaura-glow-bg)" />

  <!-- Premium Subtle Rims -->
  <rect x="2" y="2" width="508" height="508" rx="112" fill="none" stroke="rgba(255, 255, 255, 0.08)" stroke-width="1.5" />
  <rect x="4" y="4" width="504" height="504" rx="110" fill="none" stroke="rgba(0, 240, 255, 0.15)" stroke-width="1" />

  <!-- 2. The FlexAura Flexing-F Emblem -->
  <g filter="url(#flexaura-emblem-glow)">
    ${getFlexAuraMarkGroup('url(#flexaura-sil-grad)')}
  </g>
</svg>
`;
}

// Generates the Circular Icon (128x128 / 512x512) with neon rim
function generateCircularIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <radialGradient id="flexaura-dark-bg-circ" cx="50%" cy="30%" r="80%">
      <stop offset="0%" stop-color="#0f1b3a" />
      <stop offset="60%" stop-color="#070c1e" />
      <stop offset="100%" stop-color="#03050d" />
    </radialGradient>
    <linearGradient id="flexaura-neon-grad" x1="12%" y1="10%" x2="88%" y2="90%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="26%" stop-color="#00D2FF" />
      <stop offset="65%" stop-color="#0072FF" />
      <stop offset="100%" stop-color="#003ce0" />
    </linearGradient>
    <linearGradient id="flexaura-sil-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b142b" />
      <stop offset="100%" stop-color="#050914" />
    </linearGradient>
  </defs>

  <circle cx="256" cy="256" r="250" fill="url(#flexaura-dark-bg-circ)" stroke="url(#flexaura-neon-grad)" stroke-width="8" />
  <circle cx="256" cy="256" r="242" fill="none" stroke="rgba(0, 240, 255, 0.2)" stroke-width="2" />
  
  <g transform="scale(0.9) translate(28, 28)">
    ${getFlexAuraMarkGroup('url(#flexaura-sil-grad)')}
  </g>
</svg>
`;
}

// Generates the Horizontal Brand Lockup for White / Light Background
function generateLightBrandLogoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 180" fill="none">
  <defs>
    <linearGradient id="flexaura-neon-grad" x1="10%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="28%" stop-color="#00D2FF" />
      <stop offset="68%" stop-color="#0072FF" />
      <stop offset="100%" stop-color="#003ce0" />
    </linearGradient>
    <linearGradient id="flexaura-triangle-grad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0066FF" />
      <stop offset="100%" stop-color="#00E5FF" />
    </linearGradient>
    <filter id="light-logo-glow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#0072ff" flood-opacity="0.25" />
    </filter>
  </defs>

  <!-- Left Emblem (Scales 512 down to fit ~140 height) -->
  <g transform="translate(10, 10) scale(0.31)" filter="url(#light-logo-glow)">
    ${getFlexAuraMarkGroup('#091024')}
  </g>

  <!-- Divider line -->
  <line x1="175" y1="35" x2="175" y2="145" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round" />

  <!-- Wordmark FLEXAURA in bold modern geometric typography -->
  <g transform="translate(198, 42)">
    <!-- FLEXAUR -->
    <text x="0" y="62" font-family="'Inter', 'Montserrat', 'Segoe UI', -apple-system, sans-serif" font-size="64" font-weight="900" letter-spacing="4" fill="#091024">
      FLEXAUR
    </text>

    <!-- Custom 'A' with sharp electric blue triangle inside -->
    <!-- The outer legs of A -->
    <g transform="translate(396, 6)">
      <path d="M 32 0 L 0 68 L 18 68 L 32 38 L 46 68 L 64 68 L 32 0 Z" fill="#091024" />
      <!-- The signature cyan-blue triangular delta in counter of 'A' -->
      <polygon points="32,22 22,46 42,46" fill="url(#flexaura-triangle-grad)" />
    </g>

    <!-- Subtitle: GYM MANAGEMENT PLATFORM -->
    <text x="3" y="96" font-family="'Inter', 'Montserrat', 'Segoe UI', -apple-system, sans-serif" font-size="16" font-weight="700" letter-spacing="6.5" fill="#64748B">
      GYM MANAGEMENT PLATFORM
    </text>
  </g>
</svg>
`;
}

// Generates the Horizontal Brand Lockup for Dark Background
function generateDarkBrandLogoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 180" fill="none">
  <defs>
    <linearGradient id="flexaura-neon-grad" x1="10%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="28%" stop-color="#00D2FF" />
      <stop offset="68%" stop-color="#0072FF" />
      <stop offset="100%" stop-color="#003ce0" />
    </linearGradient>
    <linearGradient id="flexaura-triangle-grad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0066FF" />
      <stop offset="100%" stop-color="#00E5FF" />
    </linearGradient>
    <filter id="dark-logo-glow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="6" stdDeviation="12" flood-color="#00C4FF" flood-opacity="0.35" />
    </filter>
  </defs>

  <!-- Left Emblem (Scales 512 down to fit ~140 height) -->
  <g transform="translate(10, 10) scale(0.31)" filter="url(#dark-logo-glow)">
    ${getFlexAuraMarkGroup('#050A17')}
  </g>

  <!-- Wordmark FLEXAURA in White -->
  <g transform="translate(180, 42)">
    <text x="0" y="62" font-family="'Inter', 'Montserrat', 'Segoe UI', -apple-system, sans-serif" font-size="64" font-weight="900" letter-spacing="4" fill="#FFFFFF">
      FLEXAUR
    </text>

    <!-- Custom 'A' with sharp electric blue triangle -->
    <g transform="translate(396, 6)">
      <path d="M 32 0 L 0 68 L 18 68 L 32 38 L 46 68 L 64 68 L 32 0 Z" fill="#FFFFFF" />
      <polygon points="32,22 22,46 42,46" fill="url(#flexaura-triangle-grad)" />
    </g>

    <!-- Subtitle: GYM MANAGEMENT PLATFORM -->
    <text x="3" y="96" font-family="'Inter', 'Montserrat', 'Segoe UI', -apple-system, sans-serif" font-size="16" font-weight="700" letter-spacing="6.5" fill="#94A3B8">
      GYM MANAGEMENT PLATFORM
    </text>
  </g>
</svg>
`;
}

// Write the files to public/
const frontendPublic = path.join(__dirname, '..', 'public');
fs.writeFileSync(path.join(frontendPublic, 'favicon.svg'), generateAppIconSvg());
fs.writeFileSync(path.join(frontendPublic, 'flexaura-mark.svg'), generateAppIconSvg());
fs.writeFileSync(path.join(frontendPublic, 'flexaura-circular.svg'), generateCircularIconSvg());
fs.writeFileSync(path.join(frontendPublic, 'flexaura-logo-light.svg'), generateLightBrandLogoSvg());
fs.writeFileSync(path.join(frontendPublic, 'flexaura-logo-dark.svg'), generateDarkBrandLogoSvg());

console.log('✅ All FlexAura Brand Icons & Logos generated successfully!');
