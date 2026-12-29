package com.acme.domain.named.application

class WebByFullName {
    fun call(): Any = org.springframework.web.client.RestClient.create()
}
