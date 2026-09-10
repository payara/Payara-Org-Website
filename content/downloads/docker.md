---
title: "Docker images"
weight: 10
eyebrow: "Containers"
lede: "Official images for both runtimes, rebuilt with each release and with each JDK security update."
description: "Run Payara Community in a container using the official images, preconfigured for CI pipelines, cloud environments and local testing."
image: "artwork/page_header_2.jpg"
actions:
  - label: "Browse the images"
    url: "https://hub.docker.com/u/payara"
---

The official images carry the same distributions as the ZIP and JAR downloads,
so a container and a local unzip run the same server. Each image is rebuilt when
Payara releases and again when the bundled JDK gets a security update, so
pinning a tag pins the runtime as well as the server.

## Payara Micro in a container

Micro is the usual choice here: one process, one WAR, no domain to administer.

```dockerfile
FROM payara/micro:{{< release >}}-{{< release docker >}}
COPY target/myapp.war $DEPLOY_DIR
```

```bash
docker build -t myapp .
docker run --rm -p 8080:8080 myapp
```

## Payara Server in a container

Server images start the default domain and expose the admin console on 4848.

```bash
docker run --rm -p 8080:8080 -p 4848:4848 \
  payara/server-full:{{< release >}}-{{< release docker >}}
```

To deploy without touching the console, drop the archive into the autodeploy
directory:

```dockerfile
FROM payara/server-full:{{< release >}}-{{< release docker >}}
COPY target/myapp.war $DEPLOY_DIR
```

## Choosing a tag

| Image | What it is |
| --- | --- |
| `payara/micro` | Payara Micro, the runnable JAR |
| `payara/server-full` | Payara Server, full Jakarta EE Platform |
| `payara/server-web` | Payara Server, Web Profile |

{{% note %}}
**Pin a version.** `latest` moves every month. Tags of the form
`{{< release >}}-{{< release docker >}}` name both the server release and the JDK, which is what
you want in a build that has to reproduce.
{{% /note %}}

## Where to go next

The reference documentation covers the environment variables, the volume
layout and the health-check endpoints each image exposes.

- [Payara Server Docker documentation](https://docs.azul.com/payara-community/documentation/payara-server/)
- [Payara Micro documentation](https://docs.azul.com/payara-community/documentation/payara-micro/)
