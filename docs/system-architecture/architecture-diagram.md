# Architecture Diagrams (Deliverable 5)

## 1. High-Level Platform Architecture (Contabo Cloud)

```mermaid
flowchart TB
    subgraph Clients["Web Portals (Next.js App Router)"]
        PA["platform-admin-web"]
        SE["school-erp-web"]
        TP["teacher-portal-web"]
        FP["family-portal-web"]
    end

    NGINX["Nginx Reverse Proxy / TLS"]
    GW["API Gateway (NestJS)\nAuthN • Rate Limit • Tenant Context • Routing"]

    Clients --> NGINX --> GW

    subgraph CoreServices["Core Domain Microservices (NestJS)"]
        ID["identity-service"]
        TS["tenant-school-service"]
        AS["admissions-student-service"]
        AC["academic-service"]
        AT["attendance-service"]
        EX["examination-service"]
        FF["fees-finance-service"]
        HR["staff-hr-service"]
    end

    subgraph OpsServices["Operations, Comms & Platform Services"]
        CM["communication-service"]
        NF["notification-service"]
        TR["transport-service"]
        LI["library-inventory-service"]
        DC["document-service"]
        RA["reporting-analytics-service"]
        IG["integration-service"]
    end

    GW --> CoreServices
    GW --> OpsServices

    RMQ[("RabbitMQ Event Bus\nOutbox + DLQ")]
    RED[("Redis\nCache • Sessions • BullMQ • Rate Limit")]
    MDB[("MongoDB Replica Set (rs0)\nIsolated Logical DB per Service")]
    VOL[("Contabo Local Persistent Storage\nMounted Volume via document-service")]

    CoreServices <--> RMQ
    OpsServices <--> RMQ
    CoreServices --> RED
    OpsServices --> RED
    CoreServices --> MDB
    OpsServices --> MDB
    DC --> VOL
    RA --> VOL

    IG --> EXT["External Providers\nRazorpay • MSG91 (SMS/WhatsApp)\nEmail • FCM/APNs • Maps/GPS • APAAR/UDISE+"]
```

## 2. Microservice Internal Layered Architecture (DDD)

```mermaid
flowchart LR
    REQ["HTTP / Event Input"] --> PRES["Presentation Layer\nControllers, DTOs, Zod Pipes, Guards"]
    PRES --> APP["Application Layer\nUse Cases, Commands, Queries, Event Handlers"]
    APP --> DOM["Domain Layer\nEntities, Value Objects, Domain Rules, Events"]
    APP --> INFRA["Infrastructure Layer\nPrisma MongoDB Repositories, Outbox Publisher, Adapters"]
    INFRA --> DB[("Service-Owned MongoDB DB")]
    INFRA --> RMQ[("RabbitMQ")]
```
