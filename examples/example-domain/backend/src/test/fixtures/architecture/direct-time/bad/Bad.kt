package fixture

import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime

class Bad {
    fun a() = LocalDateTime.now()
    fun b() = Instant.now( )
    fun c() = System.currentTimeMillis() + LocalDate.MIN.year
}
