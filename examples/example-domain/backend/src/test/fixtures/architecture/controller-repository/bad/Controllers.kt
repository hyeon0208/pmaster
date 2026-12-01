package fixture

class OrderRepository

class OrderController(private val orderRepository: OrderRepository)

class MemberController {
    lateinit var memberRepository: OrderRepository
}
