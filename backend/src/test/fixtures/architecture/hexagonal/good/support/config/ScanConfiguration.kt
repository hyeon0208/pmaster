package com.acme.domain.support.config

import com.acme.domain.ShopApplication
import org.springframework.context.annotation.ComponentScan
import org.springframework.context.annotation.Configuration

@Configuration
@ComponentScan(basePackageClasses = [ShopApplication::class])
class ScanConfiguration
