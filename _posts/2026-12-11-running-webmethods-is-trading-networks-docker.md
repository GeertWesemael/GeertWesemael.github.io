---
layout: post
title: "Running webMethods Integration Server with Trading Networks in Docker Containers"
date: 2026-12-11 10:00:00 +0100
categories: [webMethods, Containers & DevOps]
tags: [webMethods, docker, docker-compose, trading-networks, integration-server, postgresql, on-premise, b2b]
summary: "A production-tested blueprint for containerizing IBM webMethods Integration Server 12.1 and Trading Networks with PostgreSQL and MWS using Docker Compose, WPM package provisioning, and startup dependency gating."
---

Containerizing enterprise integration middleware like **IBM webMethods Integration Server (IS)** and **Trading Networks (TN)** can dramatically accelerate developer onboarding, test reproducibility, and CI/CD automation. However, unlike stateless microservices, webMethods has complex startup dependencies:

1. **PostgreSQL** must be initialized with the exact product database schema (`MWS`, `IS`, `Monitor`, `TN`).
2. **My webMethods Server (MWS)** must boot, apply internal migrations, and become fully responsive before dependent services connect.
3. **Integration Server with Trading Networks** must mount database connection properties, load required JDBC drivers, install packages, and connect to MWS.

If you simply run `docker compose up` without deterministic gates, MWS and IS will crash or hang trying to connect to an uninitialized database or a non-ready MWS portal.

In this guide, we walk through a complete, reproducible **Docker Compose architecture for webMethods 12.1 & Trading Networks** that solves these dependencies with zero manual race conditions.

---

## 1. Architectural Overview & Startup Dependency Chain

To ensure zero-downtime boots and predictable startup, our Docker Compose setup enforces the following sequence:

```
┌────────────┐      ┌────────────┐      ┌────────────┐      ┌────────────┐      ┌────────────┐      ┌────────────┐
│  postgres  │ ───> │ ./init-db  │ ───> │  db-ready  │ ───> │    mws     │ ───> │ mws-ready  │ ───> │    wmtn    │
│  (DB init) │      │  (schema)  │      │  (SQL gate)│      │  (Portal)  │      │(HTTP gate) │      │(IS + TN)   │
└────────────┘      └────────────┘      └────────────┘      └────────────┘      └────────────┘      └────────────┘
```

* **`postgres`**: PostgreSQL 18 container storing central database tables for MWS, IS, Process Engine, and Trading Networks.
* **`db-ready` gate**: A lightweight container that polls PostgreSQL until all required component schemas (`TNS`, `MWS`, `ISI`) are detected.
* **`mws`**: My webMethods Server 12.1 running on port `8585`.
* **`mws-ready` gate**: A `curlimages/curl` container polling MWS HTTP endpoint until it answers `200` or `302`.
* **`wmtn`**: The customized webMethods Integration Server + Trading Networks 12.1 container on port `5555`.

---

## 2. Building Base Container Images with the IBM Installer

Before building custom layers, you create base images using the official **IBM webMethods Installer** (`IBM_webM_Install_Linux_x64.bin`).

### Step 2.1: Obtaining Your IBM Entitlement Key
1. Sign in to [myibm.ibm.com/products-services/containerlibrary](https://myibm.ibm.com/products-services/containerlibrary).
2. Copy your **Entitlement Key** (a token starting with `eyJ...`).
3. Export your credentials in your build terminal without writing them to your shell history:

```bash
export IBM_USERNAME="<your-ibmid>@ibm.com"
read -r -s -p "IBM entitlement key: " IBM_ENTITLEMENT_KEY && export IBM_ENTITLEMENT_KEY
```

### Step 2.2: Building the Base Trading Networks Image (`wmtn:12.1`)
Run the installer in headless container creation mode:

```bash
./IBM_webM_Install_Linux_x64.bin create container-image \
  --name wmtn:12.1 \
  --release 12.1 \
  --admin-password="<your-admin-password>" \
  --username "$IBM_USERNAME" \
  --password "$IBM_ENTITLEMENT_KEY" \
  --products TNServer,MSC,WSIddj,PIEWpm \
  --accept-license
```

* `TNServer`: Trading Networks Server engine.
* `MSC`: Microservices Runtime / Integration Server core.
* `WSIddj`: Database components and connectivity drivers.
* `PIEWpm`: webMethods Package Manager (WPM).

### Step 2.3: Building the My webMethods Server Base Image (`mws:12.1`)

```bash
IBM_HOME=/opt/webmethods ./IBM_webM_Install_Linux_x64.bin create container-image \
  --name mws:12.1 \
  --release 12.1 \
  --admin-password="<your-admin-password>" \
  --username "$IBM_USERNAME" \
  --password "$IBM_ENTITLEMENT_KEY" \
  --products MwsProgramFiles,TNPortal,MWScdc,TPSddj \
  --accept-license
```

---

## 3. Customizing the Trading Networks Image with WPM & JDBC

With the base image `ghcr.io/elpinjo/wmtn:12.1` in place, we build a tailored application image using a custom `Dockerfile`. This stage installs standard packages (`WmJDBCAdapter`, `WmFlatFile`), places the **PostgreSQL JDBC driver**, and deploys your custom IS packages using **WPM (webMethods Package Manager)**.

```dockerfile
# docker/tn/Dockerfile
ARG BASE_IMAGE=ghcr.io/elpinjo/wmtn:12.1
FROM ${BASE_IMAGE}

ARG WPM_CRED
ARG GIT_USER
ARG GIT_PASSWORD
ARG GIT_REPO_BASE=https://github.com/YourOrg

USER root
COPY wpm /opt/softwareag/wpm
RUN chmod -R a+rX /opt/softwareag/wpm

USER 1724
ENV PATH=/opt/softwareag/wpm/bin:$PATH
ENV JRE_HOME=/opt/softwareag/jvm/jvm
WORKDIR /opt/softwareag/wpm

# 1. Install licensed & supported IBM packages via WPM Registry
RUN /bin/sh /opt/softwareag/wpm/bin/wpm.sh install \
    -ws https://packages.webmethods.io \
    -wr licensed \
    -d /opt/webmethods/IntegrationServer \
    -j ${WPM_CRED} \
    WmJDBCAdapter:v10.3.10.25

RUN /bin/sh /opt/softwareag/wpm/bin/wpm.sh install \
    -ws https://packages.webmethods.io \
    -wr supported \
    -d /opt/webmethods/IntegrationServer \
    -j ${WPM_CRED} \
    WmFlatFile:latest

# 2. Add PostgreSQL JDBC Driver to Integration Server classpaths
ADD --chown=1724:1724 https://jdbc.postgresql.org/download/postgresql-42.7.8.jar \
    /opt/webmethods/IntegrationServer/packages/WmJDBCAdapter/code/jars/
ADD --chown=1724:1724 https://jdbc.postgresql.org/download/postgresql-42.7.8.jar \
    /opt/webmethods/IntegrationServer/lib/jars/custom/

# 3. Install internal Git-managed packages
RUN /bin/sh /opt/softwareag/wpm/bin/wpm.sh install -u ${GIT_USER} -p ${GIT_PASSWORD} -r ${GIT_REPO_BASE} -d /opt/webmethods/IntegrationServer EWP_CORE
RUN /bin/sh /opt/softwareag/wpm/bin/wpm.sh install -u ${GIT_USER} -p ${GIT_PASSWORD} -r ${GIT_REPO_BASE} -d /opt/webmethods/IntegrationServer EWP_UI
RUN /bin/sh /opt/softwareag/wpm/bin/wpm.sh install -u ${GIT_USER} -p ${GIT_PASSWORD} -r ${GIT_REPO_BASE} -d /opt/webmethods/IntegrationServer EWP_CLIENT
RUN /bin/sh /opt/softwareag/wpm/bin/wpm.sh install -u ${GIT_USER} -p ${GIT_PASSWORD} -r ${GIT_REPO_BASE} -d /opt/webmethods/IntegrationServer EWP_DB_Connection

USER 1724
WORKDIR /
```

---

## 4. Provisioning the PostgreSQL Database (`init-db.sh`)

Before MWS or Trading Networks can start, the database must contain the required webMethods 12.1 tables. We use the host `dbConfigurator.sh` utility to execute schema creation against the Postgres container.

Here is the initialization script (`init-db.sh`):

```bash
#!/bin/sh
set -eu

cd "$(dirname "$0")"
[ -f .env ] && . ./.env
DB_PORT="${DB_PORT:-5432}"
URL="jdbc:wm:postgresql://localhost:${DB_PORT};databaseName=postgres"

DBC_BIN="${DBC_BIN:-/opt/WebMethods/v12db/common/db/bin}"
DBC_JAVA_HOME="${DBC_JAVA_HOME:-/opt/WebMethods/v12db/jvm/jvm}"

export JAVA_HOME="$DBC_JAVA_HOME"

# Wait for Postgres container port to be ready
until docker compose exec -T postgres pg_isready -U postgres >/dev/null 2>&1; do
  echo "Waiting for postgres..."; sleep 3
done

# Ensure database is clean
TABLES=$(docker compose exec -T postgres psql -U postgres -tA -c "select count(*) from pg_tables where schemaname='public'")
if [ "$TABLES" != "0" ]; then
  echo "public schema already has $TABLES tables. Reset first with: docker compose down -v"
  exit 1
fi

# Run dbConfigurator for all required products
for PRODUCT in MWS IS Monitor TN; do
  echo "=== Running dbConfigurator for: $PRODUCT ==="
  "$DBC_BIN/dbConfigurator.sh" -a create -pr "$PRODUCT," -d pgsql -l "$URL" -u postgres -p "${DB_PASSWORD:-dbpassword}"
done

# Verify installed component versions
docker compose exec -T postgres psql -U postgres -c "select component_cd, component_level from installed_component order by 1"
```

---

## 5. The Complete `docker-compose.yml`

Here is the unified `docker-compose.yml` incorporating the health checks, gates, and volumes:

```yaml
name: ewp

services:
  postgres:
    image: postgres:18
    ports:
      - "${DB_PORT:-5432}:5432"
    environment:
      POSTGRES_PASSWORD: "${DB_PASSWORD:-dbpassword}"
    volumes:
      - db-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Gate 1: Blocks MWS and TN until init-db.sh has installed all 3 required components
  db-ready:
    image: postgres:18
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      PGHOST: postgres
      PGUSER: postgres
      PGPASSWORD: "${DB_PASSWORD:-dbpassword}"
    entrypoint: ["/bin/sh", "-c"]
    command:
      - |
        until [ "$$(psql -tA -c "select count(*) from installed_component where (component_cd='TNS' and component_level like 'v12%') or component_cd in ('MWS','ISI')" 2>/dev/null)" = "3" ]; do
          echo "Database not initialised yet - run ./init-db.sh"
          sleep 10
        done
        echo "Database schema verified."

  mws:
    image: ghcr.io/elpinjo/mws:12.1
    platform: linux/amd64
    ports:
      - "127.0.0.1:${MWS_PORT:-8585}:8585"
    environment:
      NODE_NAME: mws
      DB_TYPE: postgresql
      DB_URL: "jdbc:wm:postgresql://postgres:5432;DatabaseName=postgres"
      DB_USERNAME: postgres
      DB_PASSWORD: "${DB_PASSWORD:-dbpassword}"
    volumes:
      - mws-data:/opt/webmethods/MWS/volumes/data
      - mws-logs:/opt/webmethods/MWS/volumes/logs
      - mws-configs:/opt/webmethods/MWS/volumes/configs
      - mws-apps:/opt/webmethods/MWS/volumes/apps
    healthcheck:
      disable: true # Built-in check expects java on PATH
    depends_on:
      db-ready:
        condition: service_completed_successfully
    stop_grace_period: 90s

  # Gate 2: Blocks TN until MWS portal is responding with HTTP 200 or 302
  mws-ready:
    image: curlimages/curl:latest
    depends_on:
      - mws
    entrypoint: ["/bin/sh", "-c"]
    command:
      - |
        until curl -s -o /dev/null -w "%{http_code}" http://mws:8585/ | grep -qE "^(200|302)"; do
          echo "MWS initializing..."
          sleep 10
        done
        echo "MWS is up and ready."

  wmtn:
    build:
      context: ../docker/tn
      args:
        GIT_USER: "${GIT_USER:-}"
        GIT_PASSWORD: "${GIT_PASSWORD:-}"
        WPM_CRED: "${WPM_CRED:-}"
    image: ewp-tn:12.1-custom
    platform: linux/amd64
    ports:
      - "127.0.0.1:${TN_PORT:-5555}:5555"
    environment:
      SAG_IS_CONFIG_PROPERTIES: /opt/softwareag/config/application.properties
    volumes:
      - ./config/tnserver.properties:/opt/softwareag/config/application.properties:ro
      - ../../:/opt/git
    depends_on:
      mws-ready:
        condition: service_completed_successfully
    healthcheck:
      test: ["CMD", "curl", "-fsS", "http://localhost:5555/health/liveness"]
      interval: 30s
      timeout: 5s
      retries: 5
      start_period: 180s
    stop_grace_period: 90s

volumes:
  db-data:
  mws-data:
  mws-logs:
  mws-configs:
  mws-apps:
```

---

## 6. Step-by-Step Running Guide

### Step 1: Start PostgreSQL
```bash
docker compose up -d postgres
docker compose ps
```
Wait until PostgreSQL status reports `(healthy)`.

### Step 2: Initialize Database Schemas
```bash
./init-db.sh
```
This executes `dbConfigurator.sh` for `MWS`, `IS`, `Monitor`, and `TN`.

### Step 3: Build & Launch Entire Stack
```bash
docker compose build wmtn
docker compose up -d
```

### Step 4: Follow the Startup Gating in Real Time
```bash
docker compose logs -f mws-ready
```
Output:
```
MWS initializing...
MWS initializing...
MWS is up and ready.
```
Once `mws-ready` exits successfully, Docker Compose immediately starts `wmtn`.

---

## 7. First-Time Configuration in My webMethods Server

1. Open `http://localhost:8585/` in your browser and log in as `Sysadmin` with your configured administrator credentials.
2. Navigate to **Applications > Administration > User Management** and create an administrator with:
   * **TN Administrators**
   * **My webMethods Administrators**
   * **My webMethods Users**
3. Log in as your newly created user, navigate to **Applications > Administration > My webMethods > System Settings > TN Servers**.
4. Change the TN Server URL from `localhost:5555` to:
   ```text
   wmtn:5555
   ```
   *(Because both containers run within the internal Docker Compose bridge network, `wmtn:5555` resolves directly).*

Trading Networks is now accessible at `http://localhost:5555/` and integrated with MWS!

---

## 8. Common Pitfalls & Operational Troubleshooting

<div class="callout callout-warning">
  <div class="callout-title">⚠️ MWS Volume Marker Invalidation</div>
  If you ever run <code>docker compose down -v</code> to clear Postgres data, you <strong>must also clear the MWS volumes</strong>. If Postgres is reset while MWS volume data remains, MWS will fail to start with:<br>
  <code>Unable to use volume data. Volume marker is invalid.</code><br>
  Always reset database and MWS volumes together when starting from scratch.
</div>

| Issue / Error | Root Cause | Resolution |
| :--- | :--- | :--- |
| `db-ready` loops printing `Database not initialised yet` | Database schema has not been provisioned. | Run `./init-db.sh` in another terminal. |
| `init-db.sh`: `public schema already has N tables` | Existing tables exist in PostgreSQL. | Run `docker compose down -v` and re-run `./init-db.sh`. |
| TN: `expected version:v12.0 got:v11.1.fix1` | Database was created with an older configurator version. | Clean database and re-run with 12.1 `dbConfigurator.sh`. |
| `Premature end of file` in TN components | Cached JDBC connection pool issue during initial bootstrap. | In IS (`http://localhost:5555`), restart the `CentralUsers` pool in *Settings > JDBC Pools*. |

---

## Summary

By combining Docker Compose dependency gates (`db-ready` and `mws-ready`) with automated package installation via WPM, you achieve a completely reproducible local environment for **IBM webMethods Integration Server and Trading Networks 12.1**.

Developers can spin up or tear down complex multi-tier integration environments in minutes with zero manual intervention.
