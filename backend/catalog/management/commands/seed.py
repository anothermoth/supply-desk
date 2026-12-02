import random

from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.models import Offer, Product, Vendor

CATEGORIES = {
    "Exam supplies": ["Nitrile gloves", "Exam table liner", "Thermometer probe covers", "Gauze sponges", "Cotton rolls"],
    "Syringes & needles": ["Luer-lock syringe", "Hypodermic needle", "Safety needle", "Insulin syringe"],
    "Cleaning": ["Surface disinfectant", "Enzymatic cleaner", "Autoclave pouches", "Cage liner"],
    "Diagnostics": ["Rapid test kit", "Blood collection tube", "Glucose strips", "Urine cup"],
    "Wound care": ["Self-adhesive wrap", "Elastic bandage", "Sterile saline", "Suture pack"],
}
BRANDS = ["Northfield", "Brightline", "Kestrel", "Marlow", "Oakridge", "Pinecrest"]
VENDORS = ["Atlas Supply", "Harbor Distribution", "Summit Wholesale", "Lakeside Medical"]


class Command(BaseCommand):
    help = "Seed a fictional catalog. Deterministic, no network."

    def add_arguments(self, parser):
        parser.add_argument("--count", type=int, default=3000)

    @transaction.atomic
    def handle(self, *args, count, **opts):
        rng = random.Random(7)
        vendors = [Vendor.objects.get_or_create(name=n)[0] for n in VENDORS]
        made = 0
        for i in range(count):
            category = rng.choice(list(CATEGORIES))
            base = rng.choice(CATEGORIES[category])
            brand = rng.choice(BRANDS)
            size = rng.choice(["Small", "Medium", "Large", "100 ct", "500 ct", "Case of 12"])
            product, created = Product.objects.get_or_create(
                sku=f"SD-{i:05d}",
                defaults={"name": f"{brand} {base}, {size}", "brand": brand, "category": category,
                          "description": f"{base} for daily clinic use."},
            )
            if not created:
                continue
            made += 1
            anchor = rng.randint(250, 9000)
            for v in rng.sample(vendors, rng.randint(2, 4)):
                Offer.objects.create(product=product, vendor=v, in_stock=rng.random() > 0.12,
                                     unit_price_cents=max(50, int(anchor * rng.uniform(0.85, 1.2))))
        self.stdout.write(f"Seeded {made} products.")
