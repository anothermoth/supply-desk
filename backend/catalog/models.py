from django.db import models


class Vendor(models.Model):
    name = models.CharField(max_length=120, unique=True)

    def __str__(self):
        return self.name


class Product(models.Model):
    sku = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=200, db_index=True)
    brand = models.CharField(max_length=80, db_index=True)
    category = models.CharField(max_length=80, db_index=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["name", "id"]


class Offer(models.Model):
    """One vendor's price for one product. The catalog compares offers, it does not own one price."""

    product = models.ForeignKey(Product, related_name="offers", on_delete=models.CASCADE)
    vendor = models.ForeignKey(Vendor, on_delete=models.PROTECT)
    unit_price_cents = models.PositiveIntegerField()
    in_stock = models.BooleanField(default=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["product", "vendor"], name="one_offer_per_vendor")]


class Order(models.Model):
    idempotency_key = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    total_cents = models.PositiveIntegerField(default=0)


class OrderLine(models.Model):
    order = models.ForeignKey(Order, related_name="lines", on_delete=models.CASCADE)
    offer = models.ForeignKey(Offer, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField()
    unit_price_cents = models.PositiveIntegerField()  # price captured at order time
