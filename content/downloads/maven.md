---
title: "Maven and Gradle"
weight: 20
eyebrow: "Build tools"
lede: "Pull the runtime as a dependency instead of downloading it, and let the build start and stop it."
description: "Use the Payara Nexus repository, the Maven plugin and the Gradle plugin to build and test against Payara Community."
---

Everything on the downloads page also exists as a Maven artifact, which is the
better route once the runtime is part of a build rather than something you
started by hand.

## The repository

```xml
<repositories>
  <repository>
    <id>payara-nexus</id>
    <url>https://nexus.payara.fish/repository/payara-community/</url>
  </repository>
</repositories>
```

## Payara Micro as a dependency

Useful for uber-JAR packaging and for tests that need a real server.

```xml
<dependency>
  <groupId>fish.payara.extras</groupId>
  <artifactId>payara-micro</artifactId>
  <version>{{< release >}}</version>
  <scope>provided</scope>
</dependency>
```

## The Maven plugin

The plugin starts a server, deploys the module and stops it again as part of the
build, so `mvn verify` is enough to run an integration test against the real
runtime.

```xml
<plugin>
  <groupId>fish.payara.maven.plugins</groupId>
  <artifactId>payara-micro-maven-plugin</artifactId>
  <version>{{< release plugin >}}</version>
  <configuration>
    <payaraVersion>{{< release >}}</payaraVersion>
    <deployWar>true</deployWar>
  </configuration>
</plugin>
```

```bash
mvn payara-micro:start
```

## Gradle

```groovy
repositories {
  maven { url "https://nexus.payara.fish/repository/payara-community/" }
}
dependencies {
  providedCompile "fish.payara.extras:payara-micro:{{< release >}}"
}
```

The ecosystem section of the documentation covers the full plugin
configuration, the Arquillian containers and the IDE plugins.

- [Ecosystem documentation](https://docs.azul.com/payara-community/documentation/ecosystem/)
