package fixture

import java.time.Clock
import java.time.LocalDateTime

class Good(private val clock: Clock) {
    fun a() = LocalDateTime.now(clock)
}
