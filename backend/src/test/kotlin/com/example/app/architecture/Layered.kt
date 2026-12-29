package com.example.app.architecture

/** One folder for each role, shared by every feature: controller, service, repository, domain, dto. */
object Layered : FolderRules(
    inFeature = false,
    folders = listOf("controller", "service", "repository", "domain", "dto"),
    controller = "controller",
    service = "service",
    entity = "domain",
    repository = "repository",
)
