---
title: "Moving to production"
weight: 30
aliases: ["/runtimes/production/"]
eyebrow: "Community and supported, side by side"
lede: "Same codebase, different promises. Which one you want depends on whether the thing you are running can afford to move every month."
description: "How Payara Community compares with the supported Azul Payara Server and Micro builds, and when to move between them."
---

Payara Community and Azul Payara Server and Micro are built from the same source
tree. The difference is not the feature list — it is what is promised about a
given release once it has shipped.

## The trade

Community is free and moves fast. Each monthly release carries the newest
specification implementations, and each is superseded by the next one. That is
exactly what you want while you are building: the platform keeps up with the
specifications, and you are never more than a month from a fix.

It is a poor fit for something that has to sit still. A production system on a
Community release either upgrades monthly, or runs a version that nobody is
patching any more.

Azul Payara takes the opposite trade: ten years of support per release, a
published software lifecycle, and patches that arrive without a version jump.

## Side by side

| | Payara Community | Azul Payara Server / Micro |
| --- | --- | --- |
| Licence | Open source, free | Commercial subscription |
| Release cadence | Monthly | Scheduled, with patch releases |
| Support for a release | Until the next one | Ten years |
| Patches and CVE fixes | In the next monthly release | Backported to your version |
| Support | GitHub Discussions and Issues | 24/7 from Azul's Java engineers |
| Lifecycle | Not published | Published, planned against |
| Migration path | — | Same codebase, same configuration |

## What migrating involves

Not much, which is the point of building on Community in the first place. The
configuration, the deployment descriptors, the `asadmin` commands and the
Payara-specific APIs are the same. In practice it is a change of distribution
and a subscription, not a port.

## When to move

The signals are usually these:

- The system has users who notice an outage.
- An auditor wants to know how long you will be receiving security fixes.
- Upgrading the runtime every month has stopped being free in staff time.
- Someone has asked what happens when the version you shipped stops being patched.

## Learn more

- [Azul Payara Server](https://www.azul.com/products/payara-server/) — the full application server, supported
- [Azul Payara Micro](https://www.azul.com/products/payara-micro/) — the container runtime, supported
- [Why migrate to the Payara Platform](https://www.azul.com/guides/why-migrate-to-the-payara-platform/) — the case for arriving from WebLogic, WebSphere or JBoss
- [Start a trial](https://www.azul.com/azul-payara-trial/)

{{% note %}}
**Nothing forces the move.** Payara Community stays free and open source, and
plenty of people never need anything else. This page exists because the question
comes up, not because there is a wall at the end of the free tier.
{{% /note %}}
