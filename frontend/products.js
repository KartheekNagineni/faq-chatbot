// The demo shop's bags. The chatbot answers from the same list in backend/products.json,
// so change both. A test checks that they match.
const PRODUCTS = [
  {
    "id": "market-tote",
    "name": "Market Tote",
    "type": "Totes",
    "price": 24,
    "colors": ["Chili", "Sand", "Leaf"],
    "about": "Heavy cotton canvas with handles long enough for the shoulder. Folds flat into a drawer.",
    "details": "38 × 40 cm, 16 liters"
  },
  {
    "id": "everyday-backpack",
    "name": "Everyday Backpack",
    "type": "Backpacks",
    "price": 69,
    "colors": ["Indigo", "Marigold", "Charcoal"],
    "about": "One big compartment, a padded laptop sleeve and a front pocket for keys and chargers.",
    "details": "30 × 44 × 15 cm, 20 liters, fits a 15-inch laptop"
  },
  {
    "id": "weekender",
    "name": "Weekender",
    "type": "Travel",
    "price": 95,
    "colors": ["Marigold", "Leaf", "Charcoal"],
    "about": "Room for two nights away. It opens wide, and the shoulder strap comes off.",
    "details": "52 × 28 × 24 cm, 35 liters"
  },
  {
    "id": "half-moon-crossbody",
    "name": "Half Moon Crossbody",
    "type": "Small bags",
    "price": 49,
    "colors": ["Plum", "Chili", "Sand"],
    "about": "Holds a phone, a wallet and a paperback. The strap adjusts for tall and short people.",
    "details": "24 × 18 × 7 cm, 3 liters"
  },
  {
    "id": "roll-top-backpack",
    "name": "Roll Top Backpack",
    "type": "Backpacks",
    "price": 84,
    "colors": ["Leaf", "Chili", "Charcoal"],
    "about": "Coated fabric keeps rain out on the bike. Roll it down for work, or up for groceries.",
    "details": "31 × 50 × 16 cm, 22 to 28 liters, no laptop sleeve"
  },
  {
    "id": "striped-shopper",
    "name": "Striped Shopper",
    "type": "Totes",
    "price": 19,
    "colors": ["Leaf", "Indigo", "Marigold"],
    "about": "A stiff woven bag that stands up by itself while you pack it. Wipes clean.",
    "details": "42 × 34 × 20 cm, 28 liters"
  },
  {
    "id": "sling",
    "name": "City Sling",
    "type": "Small bags",
    "price": 39,
    "colors": ["Charcoal", "Indigo", "Chili"],
    "about": "Wear it across the chest or around the waist. The hidden back pocket fits a passport.",
    "details": "28 × 15 × 8 cm, 2 liters"
  },
  {
    "id": "zip-pouch",
    "name": "Zip Pouch",
    "type": "Small bags",
    "price": 14,
    "colors": ["Sand", "Plum", "Marigold"],
    "about": "For cables, pens or a toothbrush. The wrist loop clips inside any of our bigger bags.",
    "details": "22 × 15 cm"
  }
];
