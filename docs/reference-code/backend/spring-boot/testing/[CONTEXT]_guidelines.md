# Testing Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

Write tests as given-when-then with Kotest `BehaviorSpec`. Controller tests extend `BaseControllerTest`; service tests that use the database extend `BaseServiceTest`.

```kotlin
class ProfileControllerTest : BaseControllerTest() {
    init {
        given("a profile exists") {
            `when`("the get API is called") {
                then("it returns the profile") {
                    mockMvc.get("/api/v1/profiles/1").andExpect {
                        status { isOk() }
                    }
                }
            }
        }
    }
}
```

`BaseServiceTest` provides the test profile, a fixed Clock and H2 database cleanup. Tests check the behavior of users and the API, not the order of the implementation.

To run one spec, use `./gradlew test --tests <fully qualified class name>` (for example `com.example.app.profile.api.ProfileControllerTest`). Kotest does not handle wildcards in `--tests` (`*ProfileControllerTest`) and runs every spec.
