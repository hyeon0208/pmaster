package com.acme.domain.order.domain

class CartOfOrder(
    val cart: Cart,
) {
    fun line() = this.cart.Line(1)
}
