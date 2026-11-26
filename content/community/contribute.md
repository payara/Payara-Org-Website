---
title: "Contribute"
weight: 10
eyebrow: "Code and documentation"
lede: "Fork it and fix it, and we will pull it. Here is the route a change takes from your branch to a release."
description: "How to report bugs, submit pull requests and sign the contributor agreement for the Payara Platform Community Project."
actions:
  - label: "Payara on GitHub"
    url: "https://github.com/payara/Payara"
  - label: "Contributing guidelines"
    url: "https://github.com/payara/Payara/blob/main/.github/CONTRIBUTING.md"
---

The Payara Platform Community Project lives on GitHub, which means the whole
history — every fix, every review, every release tag — is public and anyone can
work in it.

## Found a bug

Open it as a [GitHub issue](https://github.com/payara/Payara/issues). What makes
an issue actionable rather than a conversation:

- The Payara version and the JDK version, exactly.
- What you did, what happened, and what you expected instead.
- The relevant stretch of `server.log`, not a screenshot of it.
- A minimal application that reproduces it, if you can get one.

That last one is the difference between a fix this month and a fix eventually.

## Fixing it yourself

1. **Check for an existing issue.** If there isn't one, open it first — it is where the design conversation happens, and it saves rewriting a patch that took the wrong turn.
2. **Fork and branch.** One branch per change; a branch that fixes two things is reviewed twice as slowly.
3. **Sign the contributor agreement.** Required before a pull request can be merged, and the reason merch turns up afterwards.
4. **Write a test.** A fix without one is a fix that comes back.
5. **Open the pull request.** Reference the issue, describe what changed and why.
6. **Respond to review.** Every change is reviewed by a committer before it lands.

The [contributing guidelines](https://github.com/payara/Payara/blob/main/.github/CONTRIBUTING.md)
have the current details on branches, commit messages and the build.

## Building from source

```bash
git clone https://github.com/payara/Payara.git
cd Payara
mvn install -DskipTests
```

The distributions land under `appserver/distributions/`. The full build with
tests takes a while — skip them for a first build, then run the ones covering
what you changed.

- [Build instructions](https://docs.azul.com/payara-community/general-info/)

## Contributions that are not code

- **Documentation.** The reference documentation takes corrections and additions the same way the code does.
- **Reproductions.** Turning a vague issue into a runnable test case is one of the most useful things anyone does here.
- **Answers.** Questions on [GitHub Discussions](https://github.com/payara/Payara/discussions) and on [Stack Overflow](https://stackoverflow.com/questions/tagged/payara) are answered largely by other users.
- **Talks and articles.** If you write or speak about Payara, tell us — we will help you reach further.
