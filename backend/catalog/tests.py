from django.test import TestCase
from rest_framework.test import APIClient

from .models import Offer, Order, Product, Vendor


class ApiTests(TestCase):
    def setUp(self):
        self.api = APIClient()
        self.a, self.b = Vendor.objects.create(name="A"), Vendor.objects.create(name="B")
        self.gloves = Product.objects.create(sku="G1", name="Nitrile gloves, Medium", brand="Kestrel", category="Exam supplies")
        self.tape = Product.objects.create(sku="T1", name="Self-adhesive wrap", brand="Marlow", category="Wound care")
        self.g_a = Offer.objects.create(product=self.gloves, vendor=self.a, unit_price_cents=1200)
        self.g_b = Offer.objects.create(product=self.gloves, vendor=self.b, unit_price_cents=900)
        self.t_a = Offer.objects.create(product=self.tape, vendor=self.a, unit_price_cents=300, in_stock=False)

    def test_search_requires_every_term(self):
        r = self.api.get("/api/products/", {"q": "nitrile medium"})
        self.assertEqual([p["sku"] for p in r.json()["results"]], ["G1"])
        self.assertEqual(self.api.get("/api/products/", {"q": "nitrile wrap"}).json()["count"], 0)

    def test_best_price_ignores_out_of_stock_offers(self):
        Offer.objects.filter(pk=self.g_b.pk).update(in_stock=False)
        data = {p["sku"]: p for p in self.api.get("/api/products/").json()["results"]}
        self.assertEqual(data["G1"]["best_price_cents"], 1200)
        self.assertIsNone(data["T1"]["best_price_cents"])

    def test_category_filter_and_list(self):
        self.assertEqual(self.api.get("/api/products/", {"category": "Wound care"}).json()["count"], 1)
        self.assertEqual(self.api.get("/api/categories/").json(), ["Exam supplies", "Wound care"])

    def test_pagination_caps_page_size(self):
        r = self.api.get("/api/products/", {"page_size": 1}).json()
        self.assertEqual(len(r["results"]), 1)
        self.assertEqual(r["count"], 2)

    def order(self, lines, key="k1"):
        return self.api.post("/api/orders/", {"lines": lines}, format="json", headers={"Idempotency-Key": key})

    def test_order_total_comes_from_server_prices(self):
        r = self.order([{"offer_id": self.g_b.id, "quantity": 3}, {"offer_id": self.g_b.id, "quantity": 1}])
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["total_cents"], 3600)
        self.assertEqual(len(r.json()["lines"]), 1)  # duplicate offers merged

    def test_order_is_idempotent(self):
        first = self.order([{"offer_id": self.g_a.id, "quantity": 2}])
        again = self.order([{"offer_id": self.g_a.id, "quantity": 2}])
        self.assertEqual((first.status_code, again.status_code), (201, 200))
        self.assertEqual(first.json()["id"], again.json()["id"])
        self.assertEqual(Order.objects.count(), 1)

    def test_order_requires_key(self):
        r = self.api.post("/api/orders/", {"lines": [{"offer_id": self.g_a.id, "quantity": 1}]}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_out_of_stock_and_unknown_offers_are_rejected_without_partial_order(self):
        r = self.order([{"offer_id": self.g_a.id, "quantity": 1}, {"offer_id": self.t_a.id, "quantity": 1}, {"offer_id": 9999, "quantity": 1}])
        self.assertEqual(r.status_code, 409)
        self.assertEqual({p["error"] for p in r.json()["lines"]}, {"out_of_stock", "unknown_offer"})
        self.assertEqual(Order.objects.count(), 0)

    def test_quantity_validation(self):
        self.assertEqual(self.order([{"offer_id": self.g_a.id, "quantity": 0}]).status_code, 400)
        self.assertEqual(self.order([]).status_code, 400)
