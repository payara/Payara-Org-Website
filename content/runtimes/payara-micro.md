---
title: "Azul Payara Micro Community"
linkTitle: "Payara Micro"
weight: 20
aliases: ["/runtimes/payara-micro/"]
eyebrow: "One runnable JAR"
lede: "No installation and no domain. Hand the JAR a WAR and it serves it — which is exactly the shape a container image wants."
description: "Azul Payara Micro Community is a single-JAR Jakarta EE and MicroProfile runtime for containers, microservices and cloud-native deployments."
actions:
  - label: "Download Payara Micro"
    url: "/downloads/#micro"
  - label: "Get started"
    url: "/get-started/payara-micro/"
logo: "img/logo/Azul_Payara_Micro_Community.png"
route_for: "Applications that are deployed"
overview: "One executable JAR with nothing to install and no domain to administer. Hand it a WAR and it serves it, which is exactly the shape a container image wants."
overview_points:
  - "<code>java -jar payara-micro.jar app.war</code>"
  - "Configuration arrives from the environment, not from disk"
  - "Instances form a cluster without a manager process"
---

Payara Micro is the same runtime as Payara Server, packaged as one executable
JAR with no installation step and nothing to administer. It starts, deploys what
you point it at, and exits when you stop it.

```bash
java -jar payara-micro-{{< release >}}.jar --deploy myapp.war
```

That property — a single immutable file plus an application — is what makes it
fit containers, CI pipelines and anything that treats a runtime as a build
artifact rather than as installed software.

## Where it fits

- **Containers.** One layer for the JAR, one for the application. Nothing to configure at image build time.
- **Microservices.** MicroProfile Config, Health, Metrics and OpenTelemetry are present, so a service is observable without extra libraries.
- **CI.** Start it, run the tests against it, stop it. No shared server to keep clean between builds.
- **Uber-JARs.** Package application and runtime into one file when the deployment target only accepts a JAR.

## Clustering without a cluster manager

Micro instances find each other over Hazelcast and form a cluster on their own.
There is no separate manager process and no static instance list, which is what
lets a cluster follow the size of a deployment rather than a configuration file.

```bash
java -jar payara-micro.jar --deploy myapp.war --clusterName orders
```

## Common command-line options

| Option | What it does |
| --- | --- |
| `--deploy <file>` | Deploy a WAR or an EAR |
| `--deploymentDir <dir>` | Deploy everything in a directory |
| `--port <n>` | HTTP port, default 8080 |
| `--contextRoot <path>` | Override the context root |
| `--clusterName <name>` | Join or form a named cluster |
| `--noCluster` | Start standalone, no Hazelcast |
| `--outputUberJar <file>` | Write runtime and application as one JAR |
| `--postbootcommandfile <file>` | Run `asadmin` commands after boot |

The full list is long and it is documented:

- [Payara Micro command-line options](https://docs.azul.com/payara-community/documentation/payara-micro/)

## Packaging an uber-JAR

```bash
java -jar payara-micro-{{< release >}}.jar \
  --deploy myapp.war \
  --outputUberJar myapp-runnable.jar

java -jar myapp-runnable.jar
```

The result contains both the runtime and the application, which is convenient
when the target platform runs a JAR and nothing else.

## Requirements

| | |
| --- | --- |
| Java | {{< release java >}} |
| Download | One JAR, no unpacking |
| Ports | 8080 by default, configurable |
| Licence | CDDL 1.1 and GPLv2 with Classpath Exception |
