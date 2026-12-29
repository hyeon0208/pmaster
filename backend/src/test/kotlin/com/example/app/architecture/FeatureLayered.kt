package com.example.app.architecture

/** A folder for each feature, and in it one for each role: order/{api, application, domain, infrastructure}. */
object FeatureLayered : FolderRules(
    inFeature = true,
    folders = listOf("api", "application", "domain", "infrastructure"),
    controller = "api",
    service = "application",
    entity = "domain",
    repository = "infrastructure",
)
