// The demo shop's bags. Each drawing is 200 by 220 and hangs from its top centre.
// It takes its color from --c, and store.css derives the shades --d and --l from that.
const COLORS = {
  Leaf: "#16936c",
  Marigold: "#f2a516",
  Chili: "#d94a2e",
  Indigo: "#3f56c4",
  Plum: "#8a3f8f",
  Sand: "#d9bd92",
  Charcoal: "#46504d",
};

const PRODUCTS = [
  {
    id: "market-tote",
    name: "Market Tote",
    type: "Totes",
    price: 24,
    colors: ["Chili", "Sand", "Leaf"],
    about: "Heavy cotton canvas with handles long enough for the shoulder. Folds flat into a drawer.",
    details: "38 × 40 cm, 16 liters",
    art: `
      <path class="line-d" stroke-width="9" d="M66 92C66-18 134-18 134 92"/>
      <path class="c" d="M36 78h128l9 127a7 7 0 0 1-7 7H34a7 7 0 0 1-7-7Z"/>
      <path class="d" d="M36 78h128l1 15H35Z"/>
      <path class="d" d="M59 91h14v23H59zm68 0h14v23h-14z"/>
      <path class="l" d="M66 134h68v44a8 8 0 0 1-8 8H74a8 8 0 0 1-8-8Z"/>
      <path class="line-d" stroke-width="3" d="M66 147h68"/>`,
  },
  {
    id: "everyday-backpack",
    name: "Everyday Backpack",
    type: "Backpacks",
    price: 69,
    colors: ["Indigo", "Marigold", "Charcoal"],
    about: "One big compartment, a padded laptop sleeve and a front pocket for keys and chargers.",
    details: "30 × 44 × 15 cm, 20 liters, fits a 15-inch laptop",
    art: `
      <path class="line-d" stroke-width="9" d="M80 44V24a20 18 0 0 1 40 0v20"/>
      <path class="d" d="M28 116h20v72H36a8 8 0 0 1-8-8Zm144 0h-20v72h12a8 8 0 0 0 8-8Z"/>
      <path class="c" d="M40 92a56 56 0 0 1 56-56h8a56 56 0 0 1 56 56v104a16 16 0 0 1-16 16H56a16 16 0 0 1-16-16Z"/>
      <path class="line-d" stroke-width="4" d="M56 108V96a43 43 0 0 1 43-43h2a43 43 0 0 1 43 43v12"/>
      <path class="l" d="M56 138a10 10 0 0 1 10-10h68a10 10 0 0 1 10 10v48a10 10 0 0 1-10 10H66a10 10 0 0 1-10-10Z"/>
      <path class="line-d" stroke-width="4" d="M66 146h68"/>
      <path class="t" d="M124 144h7v20a3.500 3.500 0 0 1-7 0ZM88 78h24v15H88z"/>`,
  },
  {
    id: "weekender",
    name: "Weekender",
    type: "Travel",
    price: 95,
    colors: ["Marigold", "Leaf", "Charcoal"],
    about: "Room for two nights away. It opens wide, and the shoulder strap comes off.",
    details: "52 × 28 × 24 cm, 35 liters",
    art: `
      <path class="line-d" stroke-width="7" d="M22 124 92 14a9 9 0 0 1 16 0l70 110"/>
      <path class="c" d="M44 104h112a34 34 0 0 1 34 34v52a22 22 0 0 1-22 22H32a22 22 0 0 1-22-22v-52a34 34 0 0 1 34-34Z"/>
      <path class="d" d="M44 104h4v108H32a22 22 0 0 1-22-22v-52a34 34 0 0 1 34-34Zm112 0h-4v108h16a22 22 0 0 0 22-22v-52a34 34 0 0 0-34-34Z"/>
      <path class="line-l" stroke-width="4" d="M56 115h88"/>
      <path class="line-t" stroke-width="8" d="M72 212v-62c0-66 56-66 56 0v62"/>
      <path class="t" d="M88 94h24v14H88z"/>`,
  },
  {
    id: "half-moon-crossbody",
    name: "Half Moon Crossbody",
    type: "Small bags",
    price: 49,
    colors: ["Plum", "Chili", "Sand"],
    about: "Holds a phone, a wallet and a paperback. The strap adjusts for tall and short people.",
    details: "24 × 18 × 7 cm, 3 liters",
    art: `
      <path class="line-t" stroke-width="6" d="M36 124 91 14a10 10 0 0 1 18 0l55 110"/>
      <path class="c" d="M24 122a10 10 0 0 1 10-10h132a10 10 0 0 1 10 10v14a76 76 0 0 1-152 0Z"/>
      <path class="d" d="M24 122a10 10 0 0 1 10-10h132a10 10 0 0 1 10 10v6c0 32-34 50-76 50s-76-18-76-50Z"/>
      <path class="line-l" stroke-width="3" stroke-dasharray="6 6" d="M34 132c4 24 32 36 66 36s62-12 66-36"/>
      <circle class="t" cx="100" cy="177" r="10"/>`,
  },
  {
    id: "roll-top-backpack",
    name: "Roll Top Backpack",
    type: "Backpacks",
    price: 84,
    colors: ["Leaf", "Chili", "Charcoal"],
    about: "Coated fabric keeps rain out on the bike. Roll it down for work, or up for groceries.",
    details: "31 × 50 × 16 cm, 22 to 28 liters",
    art: `
      <path class="line-d" stroke-width="8" d="M82 38V22a18 16 0 0 1 36 0v16"/>
      <path class="c" d="M44 56h112l8 142a14 14 0 0 1-14 14H50a14 14 0 0 1-14-14Z"/>
      <rect class="d" x="36" y="34" width="128" height="30" rx="15"/>
      <path class="line-l" stroke-width="3" d="M52 49h96"/>
      <path class="line-t" stroke-width="9" d="M68 36v96m64-96v96"/>
      <path class="l" d="M60 94h16v20H60zm64 0h16v20h-16z"/>
      <path class="d" d="M39 146h122l3 52a14 14 0 0 1-14 14H50a14 14 0 0 1-14-14Z"/>
      <path class="line-l" stroke-width="3" d="M54 162h92"/>`,
  },
  {
    id: "striped-shopper",
    name: "Striped Shopper",
    type: "Totes",
    price: 19,
    colors: ["Leaf", "Indigo", "Marigold"],
    about: "A stiff woven bag that stands up by itself while you pack it. Wipes clean.",
    details: "42 × 34 × 20 cm, 28 liters",
    art: `
      <path class="line-t" stroke-width="10" d="M64 98V52a36 40 0 0 1 72 0v46"/>
      <path class="l" d="M18 90h164l-9 115a8 8 0 0 1-8 7H35a8 8 0 0 1-8-7Z"/>
      <path class="c" d="M18 90h23.400l5 122H35a8 8 0 0 1-8-7ZM64.900 90h23.400l2 122H69.700Zm46.800 0h23.400l-4.800 122h-20.600Zm46.900 0H182l-9 115a8 8 0 0 1-8 7h-11.400Z"/>
      <path class="d" d="M18 90h164l-1 13H19Z"/>`,
  },
  {
    id: "sling",
    name: "City Sling",
    type: "Small bags",
    price: 39,
    colors: ["Charcoal", "Indigo", "Chili"],
    about: "Wear it across the chest or around the waist. The hidden back pocket fits a passport.",
    details: "28 × 15 × 8 cm, 2 liters",
    art: `
      <path class="line-d" stroke-width="10" d="M26 140C40 60 74 12 100 12s60 48 74 128"/>
      <path class="t" d="M139 58l17-9 9 18-17 9Z"/>
      <path class="c" d="M44 120h112a30 30 0 0 1 30 32c-2 34-28 56-60 56H74c-32 0-58-22-60-56a30 30 0 0 1 30-32Z"/>
      <path class="l" d="M42 156h116c-4 24-20 38-40 38H82c-20 0-36-14-40-38Z"/>
      <path class="line-d" stroke-width="4" d="M34 140h132"/>
      <path class="t" d="M148 138h7v22a3.500 3.500 0 0 1-7 0Z"/>`,
  },
  {
    id: "zip-pouch",
    name: "Zip Pouch",
    type: "Small bags",
    price: 14,
    colors: ["Sand", "Plum", "Marigold"],
    about: "For cables, pens or a toothbrush. The wrist loop clips inside any of our bigger bags.",
    details: "22 × 15 cm",
    art: `
      <path class="line-t" stroke-width="7" d="M36 116C36 60 82 58 94 18q6-12 12 0c8 34-52 50-58 98"/>
      <rect class="c" x="16" y="108" width="168" height="104" rx="12"/>
      <path class="d" d="M28 108h144a12 12 0 0 1 12 12v12H16v-12a12 12 0 0 1 12-12Z"/>
      <path class="line-l" stroke-width="4" stroke-dasharray="5 4" d="M28 121h144"/>
      <path class="t" d="M146 118h9v26a4.500 4.500 0 0 1-9 0Z"/>
      <path class="l" d="M16 172h168v16H16z"/>`,
  },
];
