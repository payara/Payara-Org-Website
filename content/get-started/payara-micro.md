---
title: "Getting started with Payara Micro"
linkTitle: "Payara Micro"
weight: 20
eyebrow: "Walkthrough"
lede: "From an empty directory to a running Jakarta EE endpoint, in one JAR and one command."
description: "Step-by-step: build a small Jakarta EE application and run it on Payara Micro Community."
route_command: "java -jar payara-micro.jar --deploy app.war"
route_for: "One runnable JAR"
route_steps: "Get the JAR · write a minimal Jakarta EE app · run it · add MicroProfile Config · health and metrics · package as one file"
---

Payara Micro has no installation and no domain, so this walkthrough is mostly
about the application.

## Before you start

A JDK — {{< release java >}} — and Maven.

## 1. Get the runtime

```bash
curl -LO https://nexus.payara.fish/repository/payara-community/fish/payara/extras/payara-micro/{{< release >}}/payara-micro-{{< release >}}.jar
```

That single file is the whole runtime. It needs no unpacking and writes nothing
outside its working directory.

## 2. A minimal application

```xml
<!-- pom.xml -->
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>hello</artifactId>
  <version>1.0</version>
  <packaging>war</packaging>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <dependencies>
    <dependency>
      <groupId>jakarta.platform</groupId>
      <artifactId>jakarta.jakartaee-web-api</artifactId>
      <version>{{< release api >}}</version>
      <scope>provided</scope>
    </dependency>
  </dependencies>
</project>
```

Two classes are enough. One switches on Jakarta REST and sets the base path:

```java
// src/main/java/com/example/hello/RestConfig.java
package com.example.hello;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;

@ApplicationPath("/api")
public class RestConfig extends Application {
}
```

The other answers:

```java
// src/main/java/com/example/hello/HelloResource.java
package com.example.hello;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

@Path("/hello")
public class HelloResource {

    @GET
    @Produces(MediaType.TEXT_PLAIN)
    public String hello() {
        return "Hello from Payara Micro";
    }
}
```

No `web.xml`, no server-specific descriptor.

## 3. Build and run

```bash
mvn package
java -jar payara-micro-{{< release >}}.jar --deploy target/hello-1.0.war --contextRoot /
```

```bash
curl http://localhost:8080/api/hello
# Hello from Payara Micro
```

## 4. Add MicroProfile Config

Micro reads `microprofile-config.properties` from the archive, and any property
can be overridden from the environment — which is how the same WAR moves between
environments without a rebuild.

```properties
# src/main/resources/META-INF/microprofile-config.properties
greeting.name=world
```

```java
@Inject
@ConfigProperty(name = "greeting.name")
String name;
```

```bash
GREETING_NAME=Brussels java -jar payara-micro-{{< release >}}.jar --deploy target/hello-1.0.war
```

## 5. Health and metrics

Two endpoints are there already, which is what a container orchestrator wants:

```bash
curl http://localhost:8080/health
curl http://localhost:8080/metrics
```

## 6. Package it as one file

```bash
java -jar payara-micro-{{< release >}}.jar \
  --deploy target/hello-1.0.war \
  --outputUberJar hello-runnable.jar

java -jar hello-runnable.jar
```

## Where to go next

- [Payara Micro documentation](https://docs.azul.com/payara-community/documentation/payara-micro/) — every command-line option
- [MicroProfile documentation](https://docs.azul.com/payara-community/documentation/microprofile/) — Config, Fault Tolerance, Metrics, Telemetry
- [Run it in a container](/downloads/docker/)
