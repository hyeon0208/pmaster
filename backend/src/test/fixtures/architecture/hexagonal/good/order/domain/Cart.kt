package com.acme.domain.order.domain

open class Cart {
    inner class Line(
        val count: Int,
    )

    open inner class Note

    fun lines(cart: Cart) = listOf(cart.Line(1), this.Line(2), listOf(cart).map { it.Line(3) })
}
