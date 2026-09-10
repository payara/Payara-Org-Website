---
title: "Community or supported: how to tell which one you need"
linkTitle: "Community or supported"
date: 2026-06-03
author: "Payara Community"
description: "Both builds come from the same source tree. The question is not which is better but whether the thing you are running can afford to move every month."
tags: ["community", "production"]
---

The question comes up on the forum most weeks, usually phrased as a comparison
of features. It is not really a feature question.

## What is actually different

Payara Community and Azul Payara are built from the same source. The difference
is what is promised about a release after it ships.

Community releases monthly and each release supersedes the last. A fix arrives in
next month's release. That is ideal while you are building: the platform tracks
the specifications closely, and you are never far from a fix.

Azul Payara supports a release for ten years, publishes a lifecycle you can plan
against, and backports patches so you do not have to take a version jump to get
a security fix.

## The honest test

Ask what happens when a CVE lands in a component you depend on.

On Community, you upgrade to the next monthly release. If your deployment process
can absorb that — a small team, a system you already deploy often — Community is
genuinely fine, and plenty of people run it that way for years.

If that upgrade needs a change window, a regression suite and three sign-offs,
then the monthly cadence has become a cost, and a supported release is cheaper
than it looks.

## Moving is not a port

Because it is the same codebase, migrating is a change of distribution rather
than a change of application. Configuration, descriptors, `asadmin` commands and
the Payara-specific APIs all carry over.

The [full comparison](/runtimes/production/) has the table.
