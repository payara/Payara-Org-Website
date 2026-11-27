---
title: "Downloads"
eyebrow: "Free, open source, no registration"
# The sections are short and follow the distribution list, not a sidebar.
toc: false
lede: "Every Payara Community artifact for the current release, plus Docker images, Maven and Gradle coordinates, and the older lines."
description: "Download Payara Server Community and Payara Micro Community, plus the embedded and multi-language builds. Docker images and Maven coordinates are on this page too."
---

## Docker images

Official images for both runtimes are on [Docker Hub]({{% link "dockerHub" %}}).
They are rebuilt with each release.

```bash
docker run --rm -p 8080:8080 -p 4848:4848 \
  payara/server-full:{{< release >}}-{{< release docker >}}
```

Pin a version: `latest` moves every month. Tags such as
`{{< release >}}-{{< release docker >}}` name both the server release and the
JDK, which is what you want in a build that has to reproduce.

## Maven and Gradle

Everything on this page is also a Maven artifact on the Payara Nexus
repository, which is the better route once the runtime is part of a build.
Repository: [{{< link nexus >}}]({{% link "nexus" %}})
Maven and Gradle plugins are described in the
[Ecosystem docs](https://docs.azul.com/payara-community/technical-documentation/ecosystem/index.html).

```xml
<repositories>
  <repository>
    <id>payara-nexus</id>
    <url>{{< link nexus >}}</url>
  </repository>
</repositories>
```

## Older versions

Payara Community 6, 5 and 4 are still downloadable from the
[Maven repository]({{% link "oldReleases" %}}), but are no
longer supported or updated.
