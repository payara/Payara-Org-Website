---
title: "Getting started with containers"
linkTitle: "Containers"
weight: 30
eyebrow: "Walkthrough"
lede: "Build an image around your WAR and run it, with nothing installed on the host but a container engine."
description: "Run Payara Community from the official Docker images, for local development and for CI."
image: "artwork/page_header_2.jpg"
route_command: "docker run -p 8080:8080 payara/micro"
route_for: "Nothing installed on the host"
route_steps: "Run the runtime · build an image around your WAR · configure from the environment · the full server · a database alongside it"
---

If the deployment target is a container, this is the shortest path: nothing is
installed on the host, and the image you test locally is the image that ships.

## 1. Run the runtime on its own

```bash
docker run --rm -p 8080:8080 payara/micro:{{< release >}}-{{< release docker >}}
```

It starts with nothing deployed, which is enough to confirm the engine and the
port mapping work before your application is in the picture.

## 2. Build an image around your application

```dockerfile
# Dockerfile
FROM payara/micro:{{< release >}}-{{< release docker >}}
COPY target/hello-1.0.war $DEPLOY_DIR
```

```bash
mvn package
docker build -t hello .
docker run --rm -p 8080:8080 hello
curl http://localhost:8080/api/hello
```

`$DEPLOY_DIR` is set by the image; anything copied there is deployed at start-up.

## 3. Configure it from the outside

MicroProfile Config reads environment variables, so a container needs no
rebuild to change its configuration:

```bash
docker run --rm -p 8080:8080 -e GREETING_NAME=Brussels hello
```

## 4. Payara Server in a container

When the application needs the full platform, or the admin console:

```bash
docker run --rm -p 8080:8080 -p 4848:4848 \
  payara/server-full:{{< release >}}-{{< release docker >}}
```

## 5. A database alongside it

```yaml
# compose.yaml
services:
  app:
    build: .
    ports: ["8080:8080"]
    environment:
      GREETING_NAME: compose
    depends_on: [db]
  db:
    image: postgres:17
    environment:
      POSTGRES_DB: shop
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
```

```bash
docker compose up --build
```

{{% note %}}
**Pin the tag.** `latest` follows the monthly release. A tag such as
`{{< release >}}-{{< release docker >}}` names the server release and the JDK, which is what a
reproducible build needs.
{{% /note %}}

## Where to go next

- [All Docker images and tags](/downloads/docker/)
- [Payara Micro documentation](https://docs.azul.com/payara-community/documentation/payara-micro/)
