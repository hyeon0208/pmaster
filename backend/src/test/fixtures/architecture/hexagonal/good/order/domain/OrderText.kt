package com.acme.domain.order.domain

class Limits(
    val MAX: Int,
)

class Item(
    val name: String,
    val limits: Limits,
)

/** Values that look like packages, and names that are only text. /* okhttp3.OkHttpClient */ kr.toss.sdk.TossClient */
class OrderText(
    val item: Item,
    val com: Item,
) {
    val name = com.name.length + item.limits.MAX + com.limits.MAX.toLong()
    val range = 0..item.limits.MAX
    val quote = '"' to '\''
    val text = "okhttp3.OkHttpClient ${item.name.uppercase()} \" kr.toss.sdk.TossClient $name.Client"
    val long = """ "kr.toss.sdk.TossClient" ${"software.amazon.S3Client"} \"""
    val price = $$"""${java.net.URI}"""
    val size = java.lang.Math.abs(-1)

    fun `is in "okhttp3`(): Boolean = this.item.limits.MAX > 0 // jakarta.persistence.Entity
}
