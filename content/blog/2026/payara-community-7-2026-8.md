---
title: "Payara Community 7.2026.8: a first look at Jakarta Agentic AI"
linkTitle: "7.2026.8 release"
date: 2026-08-19
author: "Dominika Tasarz-Sochacka"
description: "The August 2026 release brings the first preview of Jakarta Agentic AI, MicroProfile 7.1, and an upgraded OpenTelemetry instrumentation layer."
tags: ["release", "jakarta ee", "microprofile"]
# The release announcement artwork. Kept in the post rather than read from
# data/release.yaml: this post is about 7.2026.8 forever, and the data file
# moves on next month.
image: "artwork/azul_payara_community_release_202608.jpg"
---

Payara Community {{< release >}} shipped on {{< release date >}}, and the
headline is a specification that did not exist a year ago: Jakarta Agentic AI.

## Jakarta Agentic AI, in preview

Jakarta Agentic AI is the vendor-neutral specification for building AI agents as
CDI beans. That framing matters more than it sounds: it means an agent is a
managed component, with injection, interception, transactions and the security
context around it, rather than a client library bolted onto the side of an
application.

This release is a preview. The API will move before it is final, so treat it as
something to try rather than something to build a release plan on — which is
exactly what Community releases are for.

## MicroProfile 7.1

MicroProfile 7.1 is now implemented across both runtimes. If you are already
using Config, Fault Tolerance, Health, JWT or Telemetry, the upgrade is a
version bump.

## OpenTelemetry

The OpenTelemetry instrumentation has been upgraded, which mostly shows up as
better spans out of the box — fewer places where a request disappears between
the container and your code.

## Component updates

The Jakarta EE 11 implementations underneath have been refreshed, so an
application on the previous release picks up the fixes without any change of its
own.

## Getting it

```bash
curl -LO https://nexus.payara.fish/repository/payara-community/fish/payara/distributions/payara/{{< release >}}/payara-{{< release >}}.zip
```

Or from the [downloads page](/downloads/). The full list of changes is in the
[release notes](https://docs.azul.com/payara-community/release-notes/release-notes-7.2026.8.html).
