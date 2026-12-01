package com.example.app.item.api

import com.example.app.support.test.BaseControllerTest
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.post

class CreateItemTest : BaseControllerTest() {
    init {
        Given("이름이 있는 생성 요청") {
            When("생성 API를 호출하면") {
                Then("201과 id, name을 돌려준다") {
                    mockMvc.post("/api/v1/items") {
                        contentType = MediaType.APPLICATION_JSON
                        content = """{"name":"apple"}"""
                    }.andExpect {
                        status { isCreated() }
                        jsonPath("$.id") { isNumber() }
                        jsonPath("$.name") { value("apple") }
                    }
                }
            }
        }
        Given("빈 이름") {
            When("생성 API를 호출하면") {
                Then("400을 돌려준다") {
                    mockMvc.post("/api/v1/items") {
                        contentType = MediaType.APPLICATION_JSON
                        content = """{"name":" "}"""
                    }.andExpect {
                        status { isBadRequest() }
                    }
                }
            }
        }
    }
}
