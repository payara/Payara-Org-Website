---
title: "Server or Micro? Your pick."
linkTitle: "Runtimes"
eyebrow: "Runtimes"
lede: "Payara Server Community and Payara Micro Community share the same codebase and MicroProfile 7.1 implementation, packaged for two different jobs. Pick the one that fits how you deploy."
# Mostly cards rather than prose: its three short sections are not worth a
# sidebar, and a sticky one inside a single band scrolls oddly.
toc: false
description: "Payara Server Community and Payara Micro Community compared: what each is for, what they share, and which one fits your deployment."
# The two cards at the top. `docs` is a key in data/docs.yaml; `download` is the
# id of a group in data/releases.yaml. The detail lives in the documentation.
runtimes:
  - id: "server"
    title: "Payara Server Community"
    logo: "img/logo/Payara_Server_Community.png"
    kicker: "Applications that are administered"
    overview: "A full application server. Domains, a web admin console on port 4848, a scriptable command line, node clusters and session replication. Coming from GlassFish? Payara began as a fork of it, and most applications move with little change."
    points:
      - "Full Jakarta EE 11 Platform, or the Web Profile"
      - "Configuration lives in the domain and survives restarts"
      - "Everything the console does, <code>asadmin</code> also does"
    docs: "payara-server"
    download: "server"
  - id: "micro"
    title: "Payara Micro Community"
    logo: "img/logo/Payara_Micro_Community.png"
    kicker: "Applications that are deployed"
    overview: "One executable JAR with nothing to install and no domain to administer. Hand it a WAR and it serves it, which is exactly the shape a container image wants."
    points:
      - "<code>java -jar payara-micro.jar app.war</code>"
      - "Configuration arrives from the environment, not from disk"
      - "Instances form a cluster without a manager process"
    docs: "payara-micro"
    download: "micro"
---

## What they share

Both are built from the same source tree to the same specifications, so the choice is about packaging and operations rather than
about capability.

- The **Jakarta EE 11 Web Profile** APIs, and **MicroProfile 7.1** on top of
  them. Payara Server also offers the full Platform.
- Payara's own APIs: remote CDI events, clustered singletons, OpenID Connect
  and OAuth2, and the Hazelcast-backed data grid.
- The same monthly release cadence, from the same release notes.
- The same license, CDDL 1.1 and GPLv2 with Classpath Exception, with no
  registration and no license key.

An application built against the Web Profile or Core Profile APIs runs on
either. Most teams use both: Micro for services, Server for full-platform
applications or teams that want an admin console.

## Side by side

| | Payara Server | Payara Micro |
| --- | --- | --- |
| Shape | A directory you unzip | One executable JAR |
| Installation | Unpack, then start a domain | None |
| Administration | Web console on 4848, and `asadmin` | Command-line flags, and a Java API |
| Deployment | `asadmin deploy`, or the autodeploy directory | `--deploy app.war` at start-up |
| Configuration | Stored in the domain, survives restarts | Passed at start-up, or read from the environment |
| Clustering | Deployment groups and node clusters | Instances find each other automatically |
| Profiles | Full Jakarta EE Platform or Web Profile | One build |
| Suits | Applications that are administered | Applications that are deployed |

The row that decides it is usually the configuration one. If the server holds
state that an administrator maintains, Payara Server is the honest fit. If
everything about a deployment should come from the image and the environment
around it, Payara Micro is.

## Then there is production

Payara Community releases monthly and each release replaces the last, which
suits development. If a production system has to sit still, with patches and
long-term support, look at Azul Payara.
