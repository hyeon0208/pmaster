package fixture

interface QueueStore

data class QueueEntry(val id: Long)

enum class QueueEntryStatus { WAITING }
