package com.example.app.support.openapi

import com.example.app.support.test.BaseControllerTest
import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.databind.SerializationFeature
import io.kotest.assertions.fail
import org.springframework.test.web.servlet.get
import java.io.File

class OpenApiContractTest : BaseControllerTest() {
    private val mapper = ObjectMapper().enable(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS).enable(SerializationFeature.INDENT_OUTPUT)
    private val committed = File("openapi.json")

    init {
        given("백엔드 API") {
            then("생성한 OpenAPI 문서가 커밋된 openapi.json과 같다") {
                val body = mockMvc.get("/v3/api-docs").andExpect { status { isOk() } }.andReturn().response.contentAsString
                val doc = mapper.readValue(body, LinkedHashMap::class.java).apply { remove("servers") }
                val generated = mapper.writeValueAsString(doc) + "\n"
                if (System.getProperty("updateOpenApi") == "true") {
                    committed.writeText(generated)
                } else if (!committed.exists() || committed.readText() != generated) {
                    fail(
                        "backend/openapi.json is out of date with the API. " +
                            "Run `./gradlew test -PupdateOpenApi` and commit backend/openapi.json, " +
                            "then run `npm run api:types` in frontend and commit the generated types.",
                    )
                }
            }
        }
    }
}
