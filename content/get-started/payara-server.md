---
title: "Getting started with Payara Server"
linkTitle: "Payara Server"
weight: 10
eyebrow: "Walkthrough"
lede: "Download, start a domain, deploy a WAR, and find your way around the admin console."
description: "Step-by-step: install Payara Server Community, start the default domain and deploy your first application."
route_command: "bin/asadmin start-domain"
route_for: "The full application server"
route_steps: "Download and unpack · start a domain · deploy a WAR · read the log · add a database · secure the console"
---

This is the long way round on purpose: it shows where the server puts things, so
the next problem is easier to place.

## Before you start

You need a JDK — {{< release java >}} — and `JAVA_HOME` pointing at it.

```bash
java -version
echo $JAVA_HOME
```

## 1. Download and unpack

```bash
curl -LO https://nexus.payara.fish/repository/payara-community/fish/payara/distributions/payara/{{< release >}}/payara-{{< release >}}.zip
unzip payara-{{< release >}}.zip
cd payara7
```

What you now have:

| Directory | What lives there |
| --- | --- |
| `bin/` | `asadmin`, the command-line tool |
| `glassfish/domains/domain1/` | The default domain: its configuration, logs and deployments |
| `glassfish/domains/domain1/autodeploy/` | Drop an archive here and it deploys |
| `glassfish/lib/` | JDBC drivers and other shared libraries go here |

## 2. Start the default domain

```bash
bin/asadmin start-domain
```

Two ports open: **8080** for applications and **4848** for the admin console.
Open <http://localhost:4848> and the console loads with no password set, because
the default domain starts unsecured for local development.

## 3. Deploy an application

Either drop the archive in `autodeploy`:

```bash
cp ~/projects/myapp/target/myapp.war glassfish/domains/domain1/autodeploy/
```

or deploy it explicitly, which is what a script should do:

```bash
bin/asadmin deploy --contextroot /myapp ~/projects/myapp/target/myapp.war
```

Then check it:

```bash
bin/asadmin list-applications
curl -i http://localhost:8080/myapp/
```

## 4. Watch the log

```bash
tail -f glassfish/domains/domain1/logs/server.log
```

Almost every deployment failure explains itself here before it explains itself
anywhere else.

## 5. Add a database connection

Put the driver where the server can see it, then create the pool and the
resource. The pool holds the connection settings; the resource is the JNDI name
the application looks up.

```bash
cp postgresql-42.7.4.jar glassfish/lib/
bin/asadmin restart-domain

bin/asadmin create-jdbc-connection-pool \
  --datasourceclassname org.postgresql.ds.PGSimpleDataSource \
  --restype javax.sql.DataSource \
  --property user=app:password=secret:databaseName=shop:serverName=localhost:portNumber=5432 \
  ShopPool

bin/asadmin create-jdbc-resource --connectionpoolid ShopPool jdbc/shop
bin/asadmin ping-connection-pool ShopPool
```

## 6. Stop it again

```bash
bin/asadmin stop-domain
```

{{% note %}}
**Secure the console before it leaves your machine.** The default domain has no
admin password. `asadmin change-admin-password` sets one, and
`enable-secure-admin` requires it for remote access.
{{% /note %}}

## Where to go next

- [Payara Server documentation](https://docs.azul.com/payara-community/documentation/payara-server/) — domains, JVM options, security realms, monitoring
- [Getting started with Payara Micro](/get-started/payara-micro/) — the same application, no domain
- [Ask on the forum](https://forum.payara.fish/) if step three did not go as described
