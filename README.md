<p align="center">
  <img src="docs/images/circlefund-logo.png" width="120" alt="Circle Funding logo" />
</p>

<h1 align="center">Circle Funding</h1>

<p align="center">
  <strong>Fund together. Grow together.</strong>
</p>

<p align="center">
  Community-powered fundraising with shared goals, collaborative contributions, and a vision for transparent funding on Stellar.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
</p>

<p align="center">
  <a href="#-project-overview">Overview</a> ·
  <a href="#-the-problem">Problem</a> ·
  <a href="#-our-solution">Solution</a> ·
  <a href="#-funding-lifecycle">Workflow</a> ·
  <a href="#-technical-architecture">Architecture</a> ·
  <a href="#-stellar-integration">Stellar</a> ·
  <a href="#-demo-walkthrough">Demo</a> ·
  <a href="#-getting-started">Setup</a>
</p>

---

## Project Overview

Circle Funding is a community-powered fundraising platform that enables people to organize around shared financial goals through funding circles.

A funding circle is a dedicated space where an organizer can define a fundraising objective, invite participants, coordinate contributions, and monitor progress toward a target.

The platform is designed for communities, entrepreneurs, students, creators, and organizations that need a structured way to raise funds together.

Our vision is to combine an accessible fundraising experience with Stellar blockchain technology, allowing funding activity to become more transparent and verifiable.

### Platform Preview

<p align="center">
  <img src="docs/images/hero-section.png" width="100%" alt="Circle Funding landing page with animated funding visualization" />
</p>

<p align="center">
  <em>Circle Funding landing page featuring the community funding experience.</em>
</p>

---

## The Problem

Community fundraising often depends on a combination of messaging groups, spreadsheets, bank transfers, and manually maintained records.

Although these tools can support fundraising, they do not always provide a unified experience for organizers and contributors.

### 1. Fragmented fundraising

Organizers may need to use several platforms to invite participants, collect contributions, and communicate updates.

### 2. Limited transparency

Contributors may not have immediate visibility into how much has been raised or how close the community is to its target.

### 3. Manual contribution tracking

Organizers often need to reconcile payment records and maintain contribution histories manually.

### 4. Weak community coordination

Without a shared workspace, it can be difficult to keep participants engaged and informed throughout the fundraising process.

---

## Our Solution

Circle Funding brings the fundraising journey into one community-centered platform.

Instead of managing a fundraiser across multiple disconnected tools, an organizer can create a funding circle with a defined purpose and target.

Members can participate in the circle, follow funding progress, and review contribution activity through a centralized dashboard.

The planned Stellar integration extends this experience by introducing verifiable blockchain transactions and smart-contract-based funding records.

### Core Value Proposition

- **Community first:** Fundraising is organized around shared goals and participation.
- **Centralized visibility:** Members can follow funding progress from a common workspace.
- **Structured fundraising:** Every circle has a purpose, target, and associated activity.
- **Verifiable contributions:** Planned Stellar integration will enable on-chain contribution verification.
- **Accessible experience:** The interface is designed to make fundraising understandable without requiring users to understand blockchain technology.

---

## Who Is It For?

| Audience | Use case |
| --- | --- |
| Local communities | Fund shared initiatives and community projects. |
| Entrepreneurs | Raise support for small business ideas. |
| Students | Coordinate educational and academic funding. |
| Creators | Fund creative projects with community support. |
| Organizations | Organize collaborative fundraising campaigns. |

---

## Funding Lifecycle
### Funding Workflow Diagram

<p align="center">
  <img src="docs/images/circlefund-workflow.svg" width="100%" alt="Circle Funding workflow" />
</p>


The funding circle lifecycle describes how a community moves from creating a fundraising initiative to achieving its target.

```mermaid
flowchart TD
    A["Organizer creates a funding circle"] --> B["Define purpose and funding target"]
    B --> C["Invite community members"]
    C --> D["Members join the circle"]
    D --> E["Members contribute"]
    E --> F["Update funding progress"]
    F --> G{"Funding target reached?"}
    G -->|Not yet| E
    G -->|Yes| H["Funding goal achieved"]
    H --> I["Review circle activity and results"]

    classDef primary fill:#1763C6,stroke:#104A96,color:#ffffff,stroke-width:2px;
    classDef secondary fill:#EAF3FF,stroke:#2478D4,color:#123B70,stroke-width:2px;
    classDef complete fill:#123B70,stroke:#08264D,color:#ffffff,stroke-width:2px;

    class A,B,C,D primary;
    class E,F,G secondary;
    class H,I complete;
```

### Step 1 — Create a Circle

An organizer defines the purpose of the fundraiser and establishes a funding target.

For example, a community could create a circle to raise $5,000 for a local business initiative.

### Step 2 — Invite Members

The organizer invites participants to join the circle and support the shared objective.

### Step 3 — Contribute

Members contribute toward the funding target.

The planned blockchain implementation will allow contributions to be submitted through a connected Stellar wallet.

### Step 4 — Track Progress

The dashboard presents funding progress, contributions, and recent activity.

Members can follow how the circle is progressing toward its target.

### Step 5 — Achieve the Goal

When the funding target is reached, the circle can be recognized as funded.

The intended on-chain implementation will support verifiable funding records and goal status.

---

## Platform Features

### Funding Circles

Create and manage dedicated fundraising spaces with a defined purpose and funding target.

### Community Invitations

Provide an invitation experience that allows organizers to bring participants into their circles.

### Funding Dashboard

View an overview of funding statistics, active circles, contributions, and recent activity.

### Contribution Tracking

Present contribution records and show how they relate to funding targets.

### Goal Monitoring

Visualize progress toward a circle's funding objective.

### Activity History

Review recent activity associated with the funding experience.

### Platform Documentation

Access guidance explaining the platform and its main features.

---

## Technical Architecture

Circle Funding has a React frontend, a TypeScript/Fastify backend foundation, a PostgreSQL schema, and a deployed Soroban contract. Contract transaction flows and UI data integration are being implemented in milestones.

The API currently supports signed-wallet sessions and health checks. Contract reads/writes, event indexing, and the corresponding frontend screens are the next integration milestones.

```mermaid
flowchart TB
    U["Community Member"] --> UI["Circle Funding Frontend"]

    subgraph Frontend["Frontend — Implemented"]
        UI --> LP["Landing Page"]
        UI --> DB["Dashboard"]
        UI --> CM["Circle Management"]
        UI --> CT["Contributions and Activity"]
    end

    subgraph Integration["Integration Layer — Foundation"]
        API["TypeScript / Fastify API"]
        WALLET["Wallet Session API"]
        DATA["PostgreSQL + Prisma"]
    end

    subgraph Blockchain["Stellar Network — Contract Deployed"]
        TX["Stellar Transactions"]
        SC["Soroban Smart Contracts"]
        LEDGER["Verifiable On-chain Records"]
    end

    CM -.-> API
    DB -.-> API
    CT -.-> API
    API -.-> DATA
    UI -.-> WALLET
    WALLET -.-> TX
    TX -.-> SC
    SC -.-> LEDGER
    LEDGER -.-> API

    classDef frontend fill:#1763C6,stroke:#104A96,color:#ffffff,stroke-width:2px;
    classDef planned fill:#EAF3FF,stroke:#2478D4,color:#123B70,stroke-width:2px;
    classDef chain fill:#211D45,stroke:#6555AA,color:#ffffff,stroke-width:2px;

    class U,UI,LP,DB,CM,CT frontend;
    class API,WALLET,DATA planned;
    class TX,SC,LEDGER chain;
```

### Architecture Components

| Component | Responsibility | Status |
| --- | --- | --- |
| React frontend | User interface and platform navigation | Implemented |
| Dashboard | Funding overview and activity presentation | Implemented |
| Circle management | Circle creation and management interfaces | Implemented |
| Application services | TypeScript API, health routes, signed-wallet sessions | Foundation implemented |
| Persistent storage | PostgreSQL schema and initial migration | Foundation implemented |
| Stellar wallet | Wallet challenge/signature API; browser wallet adapter pending | In progress |
| Soroban contracts | CircleFund contract deployed to Testnet; instance initialization and backend client pending | Contract deployed |
| Stellar ledger | Authoritative funding transactions and indexed activity | Integration pending |

---

## Stellar Integration

Stellar is the intended blockchain infrastructure for Circle Funding.

The goal is to use Stellar's payment capabilities and Soroban smart contracts to make community contributions more transparent and verifiable.

### Why Stellar?

**Payment infrastructure**

Stellar provides infrastructure for transferring digital assets between accounts, making it suitable for contribution-based funding applications.

**Transparent records**

On-chain transactions can provide verifiable evidence of contributions, reducing reliance on manually maintained records.

**Smart contract capabilities**

Soroban can support programmable funding rules, including circle creation, funding targets, contribution accounting, and goal status.

**Wallet-based participation**

A Stellar-compatible wallet can allow members to authorize contributions using their own accounts.

### Planned On-chain Funding Flow

```mermaid
sequenceDiagram
    participant M as Member
    participant A as Circle Funding App
    participant W as Stellar Wallet
    participant S as Stellar Network
    participant C as Soroban Contract

    M->>A: Select funding circle
    M->>A: Enter contribution amount
    A->>W: Request transaction authorization
    W->>M: Review and approve transaction
    M->>W: Approve
    W->>S: Submit signed transaction
    S->>C: Execute funding contract
    C-->>S: Record contribution
    S-->>A: Return transaction result
    A-->>M: Display updated funding progress
```

### Planned Smart Contract Responsibilities

- Create funding circles with defined targets.
- Record circle organizers and participants.
- Record authorized contributions.
- Track the total amount contributed.
- Determine whether a funding target has been reached.
- Expose funding records for verification.

### Implementation Status

The current version is a frontend prototype using demonstration data.

Wallet connectivity, Soroban contracts, live transactions, and on-chain verification are planned integrations. The current demo does not transfer real funds.

---

## What Makes Circle Funding Different?

Traditional fundraising tools often focus on individual campaigns and payment collection.

Circle Funding emphasizes the ongoing relationship between a community, its funding objective, and its participants.

| Traditional manual fundraising | Circle Funding |
| --- | --- |
| Coordination across group chats | Dedicated funding circles |
| Spreadsheet-based tracking | Centralized funding dashboard |
| Manual progress updates | Visual funding progress |
| Fragmented contribution records | Organized contribution history |
| Organizer-dependent verification | Planned on-chain verification |
| Separate invitation tools | Integrated invitation interface |

The combination of community coordination, funding visibility, and planned blockchain verification is the core direction of the project.

---

## Demo Walkthrough

Judges can explore the current frontend without connecting a wallet.

### 1. Explore the Landing Page

Review the platform introduction, animated funding visualization, features, and explanation of how funding circles work.

### 2. Open the Dashboard

Navigate to the dashboard to view the demonstration funding statistics, active circles, and recent activity.

### 3. Explore Funding Circles

Open My Circles to explore existing demonstration circles and their funding objectives.

### 4. Create a Circle

Explore the create-circle interface to understand how an organizer defines a new funding initiative.

### 5. Explore Invitations

Review the invitation interface and how community members are intended to participate.

### 6. Review Contributions and Activity

Navigate to the contribution and activity views to see how funding information is presented.

### 7. Review Documentation

Open the documentation section for additional platform guidance.

**Demo note:** The frontend currently uses demonstration data. These interactions showcase the intended product experience rather than live blockchain transactions.

---

## Technology Stack

| Technology | Purpose |
| --- | --- |
| React | Component-based frontend development |
| TypeScript | Type-safe application development |
| Vite | Development server and production builds |
| Tailwind CSS | Responsive styling and visual design |
| React Router | Client-side navigation |
| Motion | Animations and interactive transitions |
| Lucide React | Interface icons |
| Stellar | Planned blockchain payment infrastructure |
| Soroban | Planned smart contract platform |

---

## Getting Started

### Prerequisites

- Node.js
- npm
- Git
- Rust and Cargo (for smart contract development)
- Stellar CLI (for contract deployment and interaction)

### Clone the Repository

```bash
git clone https://github.com/Osfoce/circle_fund.git
cd circle_fund
```

### Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed in your terminal.

### Run the Backend and Database

From the repository root:

```bash
cp backend/.env.example backend/.env
docker compose up -d postgres
cd backend
npm install
npm run db:generate
npm run db:deploy
npm run dev
```

The API listens on `http://localhost:3001`; OpenAPI docs are at `/docs`. Set `VITE_API_BASE_URL=http://localhost:3001` in the frontend environment to use the API client. See [backend setup and current routes](backend/README.md).

### Build the Frontend

From the frontend directory:

```bash
npm run build
```

### Smart Contract Development

From the repository root:

```bash
cd circlefund
cargo build
cargo test
```

### Available Frontend Scripts

| Command | Description |
| --- | --- |
| npm run dev | Start the development server |
| npm run build | Create a production build |
| npm run preview | Preview the production build |
| npm run lint | Run ESLint checks |

---
## Project Structure

```text
circle_fund/
├── circlefund/
│   ├── contracts/
│   │   └── circlefund/
│   │       ├── src/
│   │       │   ├── lib.rs
│   │       │   └── test.rs
│   │       ├── test_snapshots/
│   │       │   └── test/
│   │       └── Cargo.toml
│   ├── Cargo.toml
│   └── Cargo.lock
│
├── docs/
│   └── images/
│       ├── circlefund-logo.png
│       ├── circlefund-workflow.svg
│       └── hero-section.png
│
├── frontend/
│   ├── components/
│   │   ├── landing/
│   │   └── dashboard/
│   ├── src/
│   │   ├── assets/
│   │   │   ├── circle.png
│   │   │   ├── circlefund-create-circle.png
│   │   │   ├── circlefund-invite-community.png
│   │   │   └── circlefund-goal-reached.png
│   │   ├── components/
│   │   │   ├── landing/
│   │   │   └── dashboard/
│   │   ├── layouts/
│   │   │   └── DashboardLayout.tsx
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── CirclesPage.tsx
│   │   │   ├── CircleDetailsPage.tsx
│   │   │   ├── CreateCirclePage.tsx
│   │   │   ├── ContributionsPage.tsx
│   │   │   ├── ActivityPage.tsx
│   │   │   ├── GoalsPage.tsx
│   │   │   ├── InvitePage.tsx
│   │   │   ├── SettingsPage.tsx
│   │   │   └── DocsPage.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

---
## Development Roadmap

### Phase 1 — Frontend Experience

- [x] Landing page
- [x] Funding visualization
- [x] Dashboard interface
- [x] Funding circle management interface
- [x] Invitation interface
- [x] Contribution interface
- [x] Activity tracking interface
- [x] Platform documentation

### Phase 2 — Soroban Smart Contracts

- [x] Rust smart contract workspace
- [x] Funding circle contract implementation
- [x] Contract test cases
- [x] Test snapshot files
- [ ] Final contract validation
- [ ] Stellar testnet deployment

### Phase 3 — Application Integration

- [ ] Stellar wallet connectivity
- [ ] Frontend smart contract integration
- [ ] On-chain contributions
- [ ] On-chain governance and voting
- [ ] Transaction verification
- [ ] Live funding progress
- [ ] Persistent application records

### Phase 4 — Production Readiness

- [ ] End-to-end testing
- [ ] Smart contract security review
- [ ] Performance optimization
- [ ] Production deployment

---
## Project Status

Circle Funding is currently a frontend prototype with planned blockchain integration.

The current implementation demonstrates the product experience using sample funding data.

The next development milestone is connecting the frontend to Stellar wallets and Soroban smart contracts on testnet.

---

## Vision

We envision a future where communities can organize funding initiatives, participate in shared goals, and verify contributions through a transparent and accessible platform.

Circle Funding aims to make collaborative fundraising easier to coordinate while using blockchain technology to improve the visibility and verifiability of funding activity.

---

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Commit your changes.
5. Push your branch.
6. Open a pull request.

---

<p align="center">
  <img src="docs/images/circlefund-logo.png" width="70" alt="Circle Funding logo" />
</p>

<p align="center">
  <strong>Circle Funding</strong><br/>
  Fund together. Grow together.
</p>






