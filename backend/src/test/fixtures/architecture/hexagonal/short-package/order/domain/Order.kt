package shop.order.domain

class Order(
    val shop: Shop,
) {
    val shopName = shop.name.uppercase()
}
