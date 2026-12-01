package com.example.app.item.api

import com.example.app.support.test.BaseControllerTest
import com.jayway.jsonpath.JsonPath
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post

class GetItemTest : BaseControllerTest() {
    init {
        Given("만들어 둔 item") {
            When("id로 조회하면") {
                Then("같은 이름을 돌려준다") {
                    val body = mockMvc.post("/api/v1/items") {
                        contentType = MediaType.APPLICATION_JSON
                        content = """{"name":"pear"}"""
                    }.andExpect { status { isCreated() } }.andReturn().response.contentAsString
                    val id = JsonPath.read<Int>(body, "$.id")

                    mockMvc.get("/api/v1/items/$id").andExpect {
                        status { isOk() }
                        jsonPath("$.name") { value("pear") }
                    }
                }
            }
        }
        Given("없는 id") {
            When("조회하면") {
                Then("404를 돌려준다") {
                    mockMvc.get("/api/v1/items/999999").andExpect {
                        status { isNotFound() }
                    }
                }
            }
        }
    }
}
