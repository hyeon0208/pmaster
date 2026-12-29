# Port Context
<!-- updated: 2026-12-29 -->

A port is an interface in `application.port` that says what the core needs from the outside, in the words of the domain. A class in `adapter.out` implements it. Name one that keeps things `XxxStore`, and any other after what it does (`PaymentGateway`).

```kotlin
interface ProfileStore {
    fun find(id: Long): Profile?

    fun save(profile: Profile): Profile
}
```

- Keep every port in a folder named `port`: `application/port`, or `application/refund/port` when a feature groups its use cases. The check knows a port by that folder.
- Only the outgoing side has ports. A controller calls the service class itself.
- A port takes and returns domain objects or plain values, never an entity, `Page`, `ResponseEntity` or a type of a vendor's SDK. For a page of results, take the size and the last id and return a list.
- A port hides an outside call from whoever reads the service. Do not call a payment or another outside service through one while a transaction is open.
- Use another feature through its services, not its ports: the services hold its rules and permission checks.
- Make tokens and other secrets behind a port, with `java.security.SecureRandom` in the adapter. What `kotlin.random` gives can be guessed.

A domain class needs no Spring in its tests: make the object and call it.
