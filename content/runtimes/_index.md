---
title: "Two runtimes, one platform"
linkTitle: "Runtimes"
eyebrow: "The platform"
lede: "Payara Server and Payara Micro are the same Jakarta EE and MicroProfile implementations, packaged for two different jobs. An application moves between them without a rewrite."
# Mostly cards rather than prose: its three short sections are not worth a
# sidebar, and a sticky one inside a single band scrolls oddly.
toc: false
description: "Payara Server Community and Payara Micro Community compared: what each is for, what they share, and what changes when the work goes to production."
---

## What they share

Both are built from the same source tree and certified against the same
specifications, so the choice is about packaging and operations rather than
about capability.

- The **Jakarta EE 11 Platform** and **Web Profile** implementations, and
  **MicroProfile 7.1** on top of them.
- Payara's own APIs: remote CDI events, clustered singletons, OpenID Connect
  and OAuth2, and the Hazelcast-backed data grid.
- The same monthly release cadence, from the same release notes.
- The same licence — CDDL 1.1 and GPLv2 with Classpath Exception — with no
  registration and no restriction on commercial use.

An application built against the specification runs on either. Most teams use
both: Micro for services, Server for the application that has an admin console
somebody logs into.

## Side by side

| | Payara Server | Payara Micro |
| --- | --- | --- |
| Shape | A directory you unzip | One executable JAR |
| Installation | Unpack, then start a domain | None |
| Administration | Web console on 4848, and `asadmin` | Command-line flags, and a Java API |
| Deployment | `asadmin deploy`, or the autodeploy directory | `--deploy app.war` at start-up |
| Configuration | Stored in the domain, survives restarts | Passed at start-up, or read from the environment |
| Clustering | Deployment groups and node clusters | Instances find each other automatically |
| Profiles | Full platform or Web Profile | One build |
| Suits | Applications that are administered | Applications that are deployed |

The row that decides it is usually the configuration one. If the server holds
state that an administrator maintains, Payara Server is the honest fit. If
everything about a deployment should come from the image and the environment
around it, Payara Micro is.

## Then there is production

Community releases monthly and each release supersedes the last, which is
exactly what you want while you are building. It is a poor fit for something
that has to sit still: a production system on a Community release either
upgrades every month, or runs a version nobody is patching.

That is the whole of what the [supported builds](/runtimes/production) change — same codebase, a
ten-year lifecycle per release, and patches that arrive without a version jump.
