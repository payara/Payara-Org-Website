---
title: "A Jakarta EE endpoint in one JAR and one command"
linkTitle: "One JAR, one command"
date: 2026-07-08
author: "Payara Community"
description: "Payara Micro turns a WAR into a running service without an installation step. Here is the whole path, from an empty directory to a response."
tags: ["payara micro", "getting started"]
---

The fastest way to understand Payara Micro is to watch how little there is
between an empty directory and a working endpoint. No installer, no domain, no
descriptor.

## Two classes

One to switch Jakarta REST on:

```java
@ApplicationPath("/api")
public class RestConfig extends Application { }
```

One to answer:

```java
@Path("/hello")
public class HelloResource {
    @GET
    @Produces(MediaType.TEXT_PLAIN)
    public String hello() {
        return "Hello from Payara Micro";
    }
}
```

## One command

```bash
mvn package
java -jar payara-micro-{{< release >}}.jar --deploy target/hello-1.0.war --contextRoot /
```

```bash
curl http://localhost:8080/api/hello
```

## Why the shape matters

The runtime is one immutable file and the application is another. Nothing was
installed, nothing was configured, and nothing on the machine changed — which is
the property that makes this fit a container image, a CI job, or a laptop that
has to run four projects at once without them interfering.

The [full walkthrough](/get-started/payara-micro/) adds MicroProfile Config,
health checks and uber-JAR packaging.
