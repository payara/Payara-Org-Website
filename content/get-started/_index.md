---
title: "Get started"
eyebrow: "First five minutes"
lede: "Three ways in. Each one ends with an application answering on port 8080 — pick the one that matches how you intend to deploy, then follow its walkthrough."
description: "Choose between Payara Server, Payara Micro and a container image, then follow the full walkthrough for the one you picked."
actions:
  - label: "Download VERSION"
    url: "/downloads/"
---

## What you need first

A JDK — {{< release java >}} — and `JAVA_HOME` pointing at it. Nothing else:
no installer, no registration, no licence key.

Both runtimes take port **8080** for applications. Payara Server also takes
**4848** for the admin console and **8181** for HTTPS. All of them can be
changed.

## Which one?

| Route | Start here when |
| --- | --- |
| **Payara Server** | You want an admin console, domains and clustering, or you are moving an application off GlassFish, WebLogic or WebSphere |
| **Payara Micro** | You are building a service that will ship as a container or a runnable JAR |
| **A container** | You would rather install nothing on the machine at all |

Applications move between the two runtimes without a rewrite, so this is not a
decision you are stuck with.

## When a walkthrough runs out

The three above stop at a running application. Everything past that — JVM
options, security realms, clustering, connection pools, every `asadmin`
subcommand and every MicroProfile API — is in the
[reference documentation](/get-started/documentation/), which indexes the
thirteen sections published at docs.azul.com.

Two more places worth knowing before you need them:
[Get help](/community/get-help/) for which of GitHub Discussions, Stack Overflow and
GitHub Issues fits a given question, and
[Moving to production](/runtimes/production/) for what changes once the thing
you built has users who notice an outage.
