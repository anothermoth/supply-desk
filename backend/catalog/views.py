from django.db import IntegrityError, transaction
from django.db.models import Min, Q
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView, RetrieveAPIView

from .models import Offer, Order, OrderLine, Product
from .serializers import OrderInputSerializer, OrderSerializer, ProductSerializer


class CatalogPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 200


def product_queryset():
    in_stock = Min("offers__unit_price_cents", filter=Q(offers__in_stock=True))
    return (
        Product.objects.prefetch_related("offers__vendor").annotate(best_price_cents=in_stock).order_by("name", "id")
    )


class ProductList(ListAPIView):
    serializer_class = ProductSerializer
    pagination_class = CatalogPagination

    def get_queryset(self):
        qs = product_queryset()
        q = self.request.query_params.get("q", "").strip()
        category = self.request.query_params.get("category", "").strip()
        if q:
            for term in q.split():  # every term must match somewhere
                qs = qs.filter(Q(name__icontains=term) | Q(brand__icontains=term) | Q(sku__icontains=term))
        if category:
            qs = qs.filter(category=category)
        return qs


class ProductDetail(RetrieveAPIView):
    serializer_class = ProductSerializer
    queryset = product_queryset()


class CategoryList(APIView):
    def get(self, request):
        names = Product.objects.order_by("category").values_list("category", flat=True).distinct()
        return Response(list(names))


class OrderCreate(APIView):
    """Prices are recomputed here from the vendor offers. The client's totals are never trusted."""

    def post(self, request):
        key = request.headers.get("Idempotency-Key", "").strip()
        if not key:
            return Response({"detail": "Idempotency-Key header is required."}, status=status.HTTP_400_BAD_REQUEST)
        existing = Order.objects.filter(idempotency_key=key).first()
        if existing:
            return Response(OrderSerializer(existing).data, status=status.HTTP_200_OK)

        body = OrderInputSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        wanted = {}
        for line in body.validated_data["lines"]:  # merge duplicate offers
            wanted[line["offer_id"]] = wanted.get(line["offer_id"], 0) + line["quantity"]
        offers = {o.id: o for o in Offer.objects.select_related("product", "vendor").filter(id__in=wanted)}
        problems = []
        for offer_id in wanted:
            offer = offers.get(offer_id)
            if offer is None:
                problems.append({"offer_id": offer_id, "error": "unknown_offer"})
            elif not offer.in_stock:
                problems.append({"offer_id": offer_id, "error": "out_of_stock"})
        if problems:
            return Response({"detail": "Some lines cannot be ordered.", "lines": problems}, status=status.HTTP_409_CONFLICT)
        try:
            with transaction.atomic():
                order = Order.objects.create(idempotency_key=key)
                total = 0
                for offer_id, qty in wanted.items():
                    offer = offers[offer_id]
                    OrderLine.objects.create(order=order, offer=offer, quantity=qty, unit_price_cents=offer.unit_price_cents)
                    total += qty * offer.unit_price_cents
                order.total_cents = total
                order.save(update_fields=["total_cents"])
        except IntegrityError:  # a concurrent request with the same key won the race
            return Response(OrderSerializer(Order.objects.get(idempotency_key=key)).data, status=status.HTTP_200_OK)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
