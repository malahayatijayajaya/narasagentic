# Architecture Diagram Standards (Mermaid Markdown)

Standard reference for creating architecture and workflow diagrams (`docs/04-specifications/[MODULE]/workflows/` or `docs/01-foundation/`). Write diagrams in **Mermaid Markdown** so they render natively in GitHub, VS Code, and Antigravity; generate vector `.svg` exports only when required for sharing or verification (`graphify`).

---

## 1. Sequence Diagram (Time Chronology & Message Interactions)

- **Use for:** Transactional or multi-service flows (auth, checkout, webhook processing, async jobs).
- **Rules:**
  1. Start with `autonumber`.
  2. Use `actor` for human users and `participant` for software, services, queues, or databases.
  3. Arrows: `->>` (sync call), `-->>` (response), `-)` (async fire-and-forget).
  4. Use `alt/else`, `opt`, and `loop` blocks with concrete labels (`POST /api/v1/orders`, not `Process Data`).

```mermaid
sequenceDiagram
    autonumber
    actor User as End User
    participant FE as Frontend UI
    participant API as Backend API
    participant DB as Database

    User->>FE: Submit request
    FE->>API: POST /api/v1/resource (payload)
    activate API
    API->>DB: Validate constraints & lock record
    DB-->>API: Valid

    alt Success
        API->>DB: Commit transaction
        DB-->>API: Saved (ID)
        API-->>FE: 201 Created
        FE-->>User: Show confirmation
    else Validation / Conflict Error
        API-->>FE: 400 / 409 Structured Error
        FE-->>User: Show actionable recovery message
    end
    deactivate API
```

---

## 2. Class / Domain Diagram (Entities & Relationships)

- **Use for:** Domain models, database entity design, or service boundaries (`direction TB`).
- **Rules:** Declare visibility (`+` public, `-` private), core business attributes/methods only (omit audit boilerplate), and quoted cardinality (`"1"` to `"*"`) after all class blocks.

```mermaid
classDiagram
    direction TB

    class Order {
        -UUID id
        -DateTime createdAt
        -Decimal totalAmount
        -OrderStatus status
        +calculateTotal() Decimal
        +complete() Boolean
    }

    class OrderItem {
        -UUID id
        -Int quantity
        -Decimal unitPrice
        +subtotal() Decimal
    }

    class Product {
        +String sku
        +String name
        +Decimal price
        -Int availableStock
    }

    Order "1" *-- "1..*" OrderItem : contains
    OrderItem "*" --> "1" Product : references
```

---

## 3. Workflow Diagram (Business Process & Decision Branches)

- **Use for:** Approval flows, state transitions, and branching business SOPs (`flowchart TD`).
- **Rules:** Keep the happy path flowing top-to-bottom; branch errors/rejections sideways; label every outgoing decision edge (`-->|Yes|`, `-->|No|`); avoid infinite loops without exit conditions.

```mermaid
flowchart TD
    classDef startEnd fill:#E1F5FE,stroke:#01579B,stroke-width:2px;
    classDef task fill:#FFF9C4,stroke:#FBC02D,stroke-width:1px;
    classDef decision fill:#FFE0B2,stroke:#F57C00,stroke-width:2px;
    classDef danger fill:#FFEBEE,stroke:#C62828,stroke-width:1px;

    Start([Start: Request Submitted]):::startEnd --> Validate[Validate Input & Authz]:::task
    Validate --> CheckValid{Valid Request?}:::decision
    CheckValid -->|No| Reject[Return Structured Error]:::danger
    Reject --> EndFail([End: Rejected]):::startEnd
    CheckValid -->|Yes| Execute[Execute Domain Action]:::task
    Execute --> EndOk([End: Completed]):::startEnd
```

---

## 4. Use Case Diagram (System Boundary & Actor Capabilities)

- **Use for:** Locking feature scope and actor permissions in `PRD.md` (`flowchart LR`).
- **Rules:** Keep all use cases inside `subgraph SystemBoundary [...]`, primary actors on the left, external systems on the right, and connect actors only to use cases (never actor-to-actor).

```mermaid
flowchart LR
    Member[Primary User]
    Admin[Administrator]

    subgraph SystemBoundary [Application System Boundary]
        UC1([Manage Core Workflow])
        UC2([Verify Permissions])
        UC3([Export Report])
        UC4([Configure System Settings])
    end

    External[(External Provider / API)]

    Member --> UC1
    Admin --> UC4
    Admin --> UC3
    UC1 -.->|<<include>>| UC2
    UC1 -.->|<<extend>>| UC3
    UC1 --> External
```
