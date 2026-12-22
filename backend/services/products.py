import json
from pathlib import Path

PRODUCTS_PATH = Path(__file__).parent.parent / "products.json"

with open(PRODUCTS_PATH, encoding="utf-8") as f:
    PRODUCTS = json.load(f)


def _describe(product):
    return (
        f"{product['name']} ({product['type']}), {product['price']} euros. "
        f"{product['about']} Size: {product['details']}. "
        f"Colors: {', '.join(product['colors'])}."
    )


# Short enough to send with every question, so vague ones such as "a gift under
# 20 euros" need no search.
CATALOG = "\n".join(f"- {_describe(product)}" for product in PRODUCTS)
