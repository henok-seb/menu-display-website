import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "seed");
fs.mkdirSync(outDir, { recursive: true });

const items = [
  { key: "chechebsa", title: "Chechebsa", bg1: "#F59E0B", bg2: "#B45309", accent: "#FEF3C7", icon: "🍳" },
  { key: "avocado-toast", title: "Avocado Toast", bg1: "#65A30D", bg2: "#3F6212", accent: "#ECFCCB", icon: "🥑" },
  { key: "sambusa", title: "Crispy Sambusa", bg1: "#D97706", bg2: "#92400E", accent: "#FEF3C7", icon: "🥟" },
  { key: "lentil-soup", title: "Spiced Lentil Soup", bg1: "#EA580C", bg2: "#9A3412", accent: "#FFEDD5", icon: "🍲" },
  { key: "quinoa-salad", title: "Garden Quinoa Salad", bg1: "#16A34A", bg2: "#166534", accent: "#DCFCE7", icon: "🥗" },
  { key: "tilapia-grill", title: "Grilled Lake Tilapia", bg1: "#0284C7", bg2: "#075985", accent: "#E0F2FE", icon: "🐟" },
  { key: "tibs-platter", title: "Shekla Beef Tibs", bg1: "#DC2626", bg2: "#7F1D1D", accent: "#FEE2E2", icon: "🥩" },
  { key: "doro-wat", title: "Doro Wat", bg1: "#B91C1C", bg2: "#7C2D12", accent: "#FEE2E2", icon: "🍗" },
  { key: "truffle-pasta", title: "Wild Mushroom Pasta", bg1: "#CA8A04", bg2: "#713F12", accent: "#FEF9C3", icon: "🍝" },
  { key: "berbere-burger", title: "Berbere Smash Burger", bg1: "#E11D48", bg2: "#881337", accent: "#FFE4E6", icon: "🍔" },
  { key: "beyaynetu", title: "Beyaynetu Platter", bg1: "#059669", bg2: "#065F46", accent: "#D1FAE5", icon: "🍛" },
  { key: "spiced-fries", title: "Rosemary Fries", bg1: "#D97706", bg2: "#78350F", accent: "#FEF3C7", icon: "🍟" },
  { key: "tiramisu", title: "Macchiato Tiramisu", bg1: "#78350F", bg2: "#451A03", accent: "#FEF3C7", icon: "🍰" },
  { key: "croissant", title: "Butter Croissant", bg1: "#F59E0B", bg2: "#92400E", accent: "#FEF3C7", icon: "🥐" },
  { key: "yirgacheffe-coffee", title: "Yirgacheffe Pour-Over", bg1: "#6D28D9", bg2: "#3B0764", accent: "#EDE9FE", icon: "☕" },
  { key: "iced-macchiato", title: "Iced Spiced Macchiato", bg1: "#92400E", bg2: "#451A03", accent: "#FEF3C7", icon: "🧊" },
  { key: "mango-smoothie", title: "Mango Passion Smoothie", bg1: "#F97316", bg2: "#C2410C", accent: "#FFEDD5", icon: "🥭" },
  { key: "ginger-fizz", title: "Ginger Lime Fizz", bg1: "#10B981", bg2: "#047857", accent: "#D1FAE5", icon: "🥤" },
  { key: "tej-spritz", title: "Honey Tej Spritz", bg1: "#EAB308", bg2: "#A16207", accent: "#FEF9C3", icon: "🍸" },
  { key: "sparkling-water", title: "Ambo Sparkling Water", bg1: "#0EA5E9", bg2: "#0369A1", accent: "#E0F2FE", icon: "💧" },
];

for (const item of items) {
  const svg1 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${item.bg1}"/>
      <stop offset="100%" stop-color="${item.bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="48%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g1)"/>
  <circle cx="400" cy="270" r="240" fill="url(#glow)"/>
  <circle cx="400" cy="265" r="148" fill="${item.accent}" fill-opacity="0.16" stroke="${item.accent}" stroke-opacity="0.4" stroke-width="3"/>
  <text x="400" y="295" text-anchor="middle" font-size="112" font-family="Segoe UI Emoji, Apple Color Emoji, sans-serif">${item.icon}</text>
  <text x="400" y="475" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="700" letter-spacing="0.5">${item.title}</text>
  <text x="400" y="514" text-anchor="middle" fill="${item.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="500" opacity="0.9">CHEF PRESENTATION · PHOTO 1</text>
</svg>`;

  const svg2 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs>
    <linearGradient id="g2" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${item.bg2}"/>
      <stop offset="100%" stop-color="${item.bg1}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g2)"/>
  <rect x="44" y="44" width="712" height="512" rx="36" fill="#000000" fill-opacity="0.14" stroke="${item.accent}" stroke-opacity="0.3" stroke-width="2"/>
  <circle cx="400" cy="255" r="126" fill="${item.accent}" fill-opacity="0.2"/>
  <text x="400" y="286" text-anchor="middle" font-size="96" font-family="Segoe UI Emoji, Apple Color Emoji, sans-serif">${item.icon}</text>
  <text x="400" y="440" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700">${item.title}</text>
  <text x="400" y="480" text-anchor="middle" fill="${item.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="500">CLOSE-UP DETAIL · PHOTO 2</text>
</svg>`;

  fs.writeFileSync(path.join(outDir, `${item.key}-1.svg`), svg1, "utf8");
  fs.writeFileSync(path.join(outDir, `${item.key}-2.svg`), svg2, "utf8");
}

const logoKaffa = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <rect width="128" height="128" rx="28" fill="#B45309"/>
  <circle cx="64" cy="64" r="42" fill="#FEF3C7" fill-opacity="0.18" stroke="#FEF3C7" stroke-width="3"/>
  <text x="64" y="78" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="44" font-weight="800">KH</text>
</svg>`;

const logoZoma = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <rect width="128" height="128" rx="28" fill="#0F766E"/>
  <circle cx="64" cy="64" r="42" fill="#CCFBF1" fill-opacity="0.18" stroke="#99F6E4" stroke-width="3"/>
  <text x="64" y="78" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="44" font-weight="800">ZB</text>
</svg>`;

fs.writeFileSync(path.join(outDir, "logo-kaffa.svg"), logoKaffa, "utf8");
fs.writeFileSync(path.join(outDir, "logo-zoma.svg"), logoZoma, "utf8");

console.log(`Generated ${items.length * 2 + 2} seed SVG assets in ${outDir}`);
