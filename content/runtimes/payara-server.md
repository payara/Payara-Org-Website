---
title: "Azul Payara Server Community"
linkTitle: "Payara Server"
weight: 10
aliases: ["/runtimes/payara-server/"]
eyebrow: "Full application server"
lede: "Domains, clustering, an admin console and a scriptable command line — the shape most Jakarta EE applications already expect."
description: "Azul Payara Server Community is the open source full Jakarta EE application server, and a drop-in home for applications arriving from GlassFish."
actions:
  - label: "Download Payara Server"
    url: "/downloads/#server"
  - label: "Get started"
    url: "/get-started/payara-server/"
logo: "img/logo/Azul_Payara_Server_Community.png"
route_for: "Applications that are administered"
overview: "A full application server. Domains, a web admin console on port 4848, a scriptable command line, node clusters and session replication — and a drop-in home for applications arriving from GlassFish."
overview_points:
  - "Full Jakarta EE 11 Platform, or the Web Profile"
  - "Configuration lives in the domain and survives restarts"
  - "Everything the console does, <code>asadmin</code> also does"
---

Payara Server Community is the full application server: you unzip it, start a
domain and administer it, either from a browser or from a script. It implements
the whole Jakarta EE Platform, so applications built against the specification
run without server-specific glue.

## What you get

- **Admin console.** A web interface on port 4848 for deployments, JDBC pools, JMS destinations, security realms and the log viewer.
- **`asadmin`.** Everything the console does, as a command, which is what makes a server reproducible from a script rather than from a checklist.
- **Domains.** A domain is a configuration and a set of instances. One machine can host several, which is how a developer keeps projects apart.
- **Clustering.** Deployment groups and Hazelcast-backed session replication, so an instance can be lost without losing sessions.
- **Two profiles.** The full platform, or the Web Profile when the extra APIs are not needed.

## Coming from GlassFish

Payara Server started as a fork of GlassFish and stayed compatible with its
deployment descriptors, its directory layout and its `asadmin` vocabulary. In
practice a GlassFish application deploys unchanged, and the operational
knowledge transfers with it.

What changes is the pace: Payara Community ships every month, and each release
carries the newest specification implementations rather than waiting for a
platform-wide milestone.

## The Jakarta EE APIs

Payara Server {{< release >}} is certified against the Jakarta EE 11 Platform
and Web Profile, and implements MicroProfile 7.1 on top. That means CDI,
Faces, Persistence, REST, WebSocket, Messaging, Security and the rest are
present and configured — there is nothing to add to a WAR to reach them.

- [Application development documentation](https://docs.azul.com/payara-community/documentation/application-development/)
- [Which implementation backs each spec](https://docs.azul.com/payara-community/documentation/dependencies/)

## Beyond the specification

A handful of APIs are Payara's own, and they are the reason some teams pick it
over a bare specification implementation:

- **Remote CDI events** — fire a CDI event on one instance, observe it on another.
- **Clustered singletons** — one bean instance across the whole cluster, not one per JVM.
- **OpenID Connect and OAuth2** — annotation-driven, without a third-party filter.
- **Hazelcast integration** — a cache and a session store that are already wired up.

- [Public API documentation](https://docs.azul.com/payara-community/documentation/public-api/)

## Requirements

| | |
| --- | --- |
| Java | {{< release java >}} |
| Disk | Around 500 MB unpacked for the full profile |
| Ports | 8080 (HTTP), 8181 (HTTPS), 4848 (admin), 9009 (debug) |
| Licence | CDDL 1.1 and GPLv2 with Classpath Exception |

{{% note %}}
**Community releases supersede each other.** There is no patch stream — a fix
lands in the following month's release. If you need a fixed version to stay
fixed for years, that is what [Azul Payara Server](/runtimes/production/) is for.
{{% /note %}}
