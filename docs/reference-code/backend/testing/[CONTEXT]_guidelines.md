# Testing Context

테스트는 Kotest `BehaviorSpec`의 given-when-then으로 작성한다. Controller는 `BaseControllerTest`, DB를 쓰는 Service는 `BaseServiceTest`를 상속한다.

```kotlin
class ProfileControllerTest : BaseControllerTest() {
    init {
        given("프로필이 존재할 때") {
            `when`("조회 API를 호출하면") {
                then("프로필을 반환한다") {
                    mockMvc.get("/api/v1/profiles/1").andExpect {
                        status { isOk() }
                    }
                }
            }
        }
    }
}
```

`BaseServiceTest`는 test profile, 고정 Clock, H2 DB 정리를 제공한다. 테스트는 구현 순서가 아닌 사용자와 API의 동작을 검증한다.
