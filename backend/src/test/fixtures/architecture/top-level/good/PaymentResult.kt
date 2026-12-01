package fixture

sealed interface PaymentResult

data class Paid(val id: Long) : PaymentResult

data object Failed : PaymentResult

private class Helper

const val LIMIT = 1
