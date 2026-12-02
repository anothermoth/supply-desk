from rest_framework import serializers

from .models import Offer, Order, OrderLine, Product


class OfferSerializer(serializers.ModelSerializer):
    vendor = serializers.CharField(source="vendor.name")

    class Meta:
        model = Offer
        fields = ["id", "vendor", "unit_price_cents", "in_stock"]


class ProductSerializer(serializers.ModelSerializer):
    best_price_cents = serializers.IntegerField(read_only=True, allow_null=True)
    offers = OfferSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = ["id", "sku", "name", "brand", "category", "description", "best_price_cents", "offers"]


class LineInputSerializer(serializers.Serializer):
    offer_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, max_value=999)


class OrderInputSerializer(serializers.Serializer):
    lines = LineInputSerializer(many=True, allow_empty=False)


class OrderLineSerializer(serializers.ModelSerializer):
    product = serializers.CharField(source="offer.product.name")
    vendor = serializers.CharField(source="offer.vendor.name")

    class Meta:
        model = OrderLine
        fields = ["offer_id", "product", "vendor", "quantity", "unit_price_cents"]


class OrderSerializer(serializers.ModelSerializer):
    lines = OrderLineSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ["id", "created_at", "total_cents", "lines"]
