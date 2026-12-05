// Generates the favicon, app icons and the Open Graph / Twitter share image.
// Run: npm run assets   (then optionally `python scripts/grain.py` to add film grain to the OG image)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const font = (pkg, file) => readFileSync(join(root, "node_modules/@fontsource", pkg, "files", file));
const fonts = [
  { name: "Unbounded", data: font("unbounded", "unbounded-latin-900-normal.woff"), weight: 900, style: "normal" },
  { name: "Unbounded", data: font("unbounded", "unbounded-latin-800-normal.woff"), weight: 800, style: "normal" },
  { name: "Anton", data: font("anton", "anton-latin-400-normal.woff"), weight: 400, style: "normal" },
  { name: "Bricolage", data: font("bricolage-grotesque", "bricolage-grotesque-latin-600-normal.woff"), weight: 600, style: "normal" },
  { name: "Mono", data: font("space-mono", "space-mono-latin-700-normal.woff"), weight: 700, style: "normal" },
];

const YEAR = process.env.WRAP_YEAR ?? "2026";
const INK = "#0d0b14";

// ---------------------------------------------------------------- mark (kept in sync with src/components/Logo.tsx)
const markSvg = (stroke = 3.5) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff5c8a"/><stop offset="55%" stop-color="#8b5cff"/><stop offset="100%" stop-color="#2f7bff"/></linearGradient></defs>
<path d="M14 16 H50 A9 9 0 0 1 59 25 V43 A9 9 0 0 1 50 52 H27 L15 61 V52 H14 A9 9 0 0 1 5 43 V25 A9 9 0 0 1 14 16 Z" fill="url(#g)" stroke="${INK}" stroke-width="${stroke}" stroke-linejoin="round"/>
<path d="M29 16 V52 H36 V16 Z" fill="#ffd23f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<path d="M5 31 H59 V37 H5 Z" fill="#ffd23f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<path d="M32.5 16 C 24 4, 14 8, 18 15 C 21 19, 28 17, 32.5 16 Z" fill="#ffd23f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<path d="M32.5 16 C 41 4, 51 8, 47 15 C 44 19, 37 17, 32.5 16 Z" fill="#ffd23f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<path d="M11 27 C 11 22, 14 20, 19 20" fill="none" stroke="#fff" stroke-opacity="0.8" stroke-width="3" stroke-linecap="round"/>
</svg>`;
const dataUri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

// ---------------------------------------------------------------- tiny element helper for satori
const h = (type, style = {}, ...children) => {
  const kids = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  const props = { style: { display: "flex", ...style } };
  if (type === "img") {
    const { src, ...rest } = style;
    return { type, props: { src, style: rest, width: rest.width, height: rest.height } };
  }
  if (kids.length === 1) props.children = kids[0];
  else if (kids.length) props.children = kids;
  return { type, props };
};

const mesh = (base, blobs) =>
  [
    `radial-gradient(circle at ${blobs[0][0]} ${blobs[0][1]}, ${blobs[0][2]} 0%, transparent 45%)`,
    `radial-gradient(circle at ${blobs[1][0]} ${blobs[1][1]}, ${blobs[1][2]} 0%, transparent 50%)`,
    `radial-gradient(circle at ${blobs[2][0]} ${blobs[2][1]}, ${blobs[2][2]} 0%, transparent 45%)`,
    `radial-gradient(circle at ${blobs[3][0]} ${blobs[3][1]}, ${blobs[3][2]} 0%, transparent 50%)`,
    `linear-gradient(135deg, ${base}, ${base})`,
  ].join(", ");

async function render(node, width, height) {
  const svg = await satori(node, { width, height, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
}

// ---------------------------------------------------------------- app icon
function iconNode(size, { maskable = false } = {}) {
  const pad = maskable ? size * 0.2 : size * 0.12;
  return h(
    "div",
    {
      width: size,
      height: size,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: maskable ? 0 : size * 0.22,
      backgroundImage: mesh("#dfeeff", [
        ["20%", "20%", "#ffb3cf"],
        ["85%", "15%", "#c3b2ff"],
        ["80%", "90%", "#8fc2ff"],
        ["10%", "90%", "#fff3b8"],
      ]),
    },
    h("img", { src: dataUri(markSvg(3)), width: size - pad * 2, height: size - pad * 2 }),
  );
}

// ---------------------------------------------------------------- OG image (X black style, matches the landing page)
const X_PATH = "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z";
const xLogo = (color = "#000") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="${X_PATH}" fill="${color}"/></svg>`;
const squiggle = (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 24" width="120" height="24" preserveAspectRatio="none"><path d="M2 12 C 12 0, 22 0, 32 12 S 52 24, 62 12 S 82 0, 92 12 S 112 24, 118 12" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/></svg>`;

/** Post-style speech bubble (same as the site's Bubble): solid box, offset shadow. */
function bubble(text, { dark = false, shadow = "#ff3d6e", size = 22, rotate = 0 } = {}) {
  return h(
    "div",
    {
      fontFamily: "Anton",
      fontSize: size,
      color: dark ? INK : "#fff",
      background: dark ? "#fff" : INK,
      borderRadius: 16,
      padding: "7px 18px 6px",
      transform: `rotate(${rotate}deg)`,
      boxShadow: `5px 5px 1px ${shadow}`,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    text,
  );
}

function miniCard({ bg, rotate, top, left, children }) {
  return h(
    "div",
    {
      position: "absolute",
      top,
      left,
      width: 250,
      height: 444,
      borderRadius: 26,
      border: "2px solid rgba(255,255,255,0.22)",
      backgroundImage: bg,
      transform: `rotate(${rotate}deg)`,
      boxShadow: "0 24px 50px rgba(0,0,0,0.75)",
      flexDirection: "column",
      alignItems: "center",
      padding: "22px 18px",
    },
    children,
  );
}

function chip(d, color, rotate) {
  return h(
    "div",
    {
      width: 70,
      height: 70,
      borderRadius: 20,
      backgroundImage: `radial-gradient(circle at 32% 28%, #ffffff 0%, ${color} 38%, ${color} 70%, #00000066 100%)`,
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "Anton",
      fontSize: 46,
      color: "#fff",
      transform: `rotate(${rotate}deg)`,
      marginLeft: -5,
    },
    d,
  );
}

function ogNode() {
  const bar = (hgt, peak) => h("div", { width: 13, height: hgt, borderRadius: 6, background: peak ? "#ff3d6e" : "#7fa6ff", border: `2px solid ${INK}` });
  return h(
    "div",
    {
      width: 1200,
      height: 630,
      position: "relative",
      backgroundImage: mesh("#000000", [
        ["2%", "70%", "rgba(29,155,240,0.55)"],
        ["95%", "0%", "rgba(120,86,255,0.5)"],
        ["55%", "110%", "rgba(249,24,128,0.38)"],
        ["40%", "0%", "rgba(29,155,240,0.12)"],
      ]),
      fontFamily: "Bricolage",
      color: "#fff",
      overflow: "hidden",
    },
    // left column
    h(
      "div",
      { position: "absolute", left: 66, top: 52, flexDirection: "column", width: 640 },
      h(
        "div",
        { alignItems: "center", gap: 14 },
        h("img", { src: dataUri(markSvg()), width: 56, height: 56 }),
        h("div", { fontFamily: "Unbounded", fontWeight: 800, fontSize: 38, letterSpacing: -2 }, "yapped"),
      ),
      h("div", { marginTop: 34 }, bubble(`Your ${YEAR} recap is here`, { dark: true, shadow: "#1d9bf0", size: 28, rotate: -3 })),
      h(
        "div",
        { flexDirection: "column", marginTop: 30, fontFamily: "Unbounded", fontWeight: 900, fontSize: 74, lineHeight: 1, letterSpacing: -4 },
        h("div", {}, "Your year"),
        h(
          "div",
          { alignItems: "center" },
          "on",
          h("div", { marginLeft: 18, marginRight: 4, width: 84, height: 80, background: "#fff", borderRadius: 16, alignItems: "center", justifyContent: "center" }, h("img", { src: dataUri(xLogo("#000")), width: 54, height: 54 })),
          ",",
        ),
        h(
          "div",
          { flexDirection: "column", alignSelf: "flex-start" },
          "yapped.",
          h("img", { src: dataUri(squiggle("#f91880")), width: 330, height: 22, marginTop: -2 }),
        ),
      ),
      h("div", { marginTop: 22, fontSize: 24, color: "rgba(255,255,255,0.68)", lineHeight: 1.35, width: 520 }, "8 story cards about your posting year. Read-only, private, free."),
    ),
    // right: fanned cards
    miniCard({
      bg: mesh("#120d26", [
        ["20%", "20%", "#5a3bff"],
        ["80%", "80%", "#ff3d8b"],
        ["90%", "10%", "#1fc4ff"],
        ["10%", "90%", "#2a1a6e"],
      ]),
      rotate: -10,
      top: 120,
      left: 705,
      children: [
        bubble("Your daily rhythm", { dark: true, shadow: "#c8ff3d", size: 20 }),
        h("div", { marginTop: 46, width: 150, height: 150, borderRadius: 999, border: "4px dashed rgba(255,255,255,0.55)", alignItems: "center", justifyContent: "center", flexDirection: "column", color: "#fff" },
          h("div", { fontFamily: "Anton", fontSize: 46 }, "2 AM"),
          h("div", { fontFamily: "Mono", fontSize: 12, letterSpacing: 2 }, "PEAK HOUR"),
        ),
        h("div", { marginTop: 40, fontFamily: "Anton", fontSize: 34, color: INK, background: "#fff", borderRadius: 16, padding: "4px 18px", transform: "rotate(-4deg)", boxShadow: "5px 5px 1px #c8ff3d" }, "NIGHT OWL"),
      ],
    }),
    miniCard({
      bg: mesh("#fff1c9", [
        ["10%", "10%", "#ffd84d"],
        ["90%", "30%", "#ff9db6"],
        ["50%", "100%", "#ffb38a"],
        ["0%", "70%", "#fff2a8"],
      ]),
      rotate: 9,
      top: 120,
      left: 930,
      children: [
        bubble("Your busiest month", { shadow: "#ff3d6e", size: 20 }),
        h("div", { marginTop: 32, fontFamily: "Anton", fontSize: 58, color: INK }, "OCTOBER"),
        h("div", { marginTop: 24, alignItems: "flex-end", gap: 5, height: 150 }, [40, 62, 50, 75, 58, 66, 80, 70, 96, 148, 72, 30].map((v, i) => bar(v, i === 9))),
      ],
    }),
    miniCard({
      bg: mesh("#000000", [
        ["10%", "15%", "rgba(29,155,240,0.45)"],
        ["95%", "45%", "rgba(120,86,255,0.35)"],
        ["30%", "95%", "rgba(249,24,128,0.3)"],
        ["80%", "95%", "rgba(29,155,240,0.12)"],
      ]),
      rotate: 1,
      top: 84,
      left: 818,
      children: [
        bubble("Your top post", { dark: true, shadow: "#1d9bf0", size: 22 }),
        h("div", { marginTop: 24, width: 214, flexDirection: "column", background: "#fff", color: INK, borderRadius: 18, padding: 14, boxShadow: "5px 5px 1px #1d9bf0" },
          h("div", { fontSize: 17, lineHeight: 1.3 }, "shipped my side project at 2am and it actually works??"),
          h("div", { marginTop: 12, fontFamily: "Mono", fontSize: 13, gap: 14 }, h("div", {}, "4.8K LIKES"), h("div", {}, "612 REPOSTS")),
        ),
        h("div", { marginTop: 40 }, chip(YEAR[0], "#1d9bf0", -8), chip(YEAR[1], "#f91880", 6), chip(YEAR[2], "#ffb800", -4), chip(YEAR[3], "#7856ff", 8)),
      ],
    }),
  );
}

// ---------------------------------------------------------------- ICO (PNG entries)
function ico(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

const out = (p, data) => {
  writeFileSync(join(root, p), data);
  console.log("wrote", p, `${Math.round(data.length / 1024)} KB`);
};

const plainMark = (size) => new Resvg(markSvg(size <= 32 ? 4.5 : 3.5), { fitTo: { mode: "width", value: size } }).render().asPng();

out("src/app/icon.svg", Buffer.from(markSvg()));
out("src/app/favicon.ico", ico([16, 32, 48].map((size) => ({ size, data: plainMark(size) }))));
out("src/app/apple-icon.png", await render(iconNode(180, { maskable: true }), 180, 180));
out("public/icon-192.png", await render(iconNode(192), 192, 192));
out("public/icon-512.png", await render(iconNode(512), 512, 512));
out("public/icon-maskable-512.png", await render(iconNode(512, { maskable: true }), 512, 512));
const og = await render(ogNode(), 1200, 630);
out("src/app/opengraph-image.png", og);
out("src/app/twitter-image.png", og);
