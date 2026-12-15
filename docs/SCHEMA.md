# MarketPulse — Database Design

Nine MongoDB collections. All schemas use Mongoose with `timestamps: true`, required-field
validation and indexes on frequently queried fields.

```mermaid
erDiagram
  USER ||--o{ COMPANY : "assignedTo"
  USER ||--o{ LEAD : "assignedTo"
  USER ||--o{ TASK : "assignedTo"
  USER ||--o{ NOTIFICATION : receives
  COMPANY ||--o{ CONTACT : has
  COMPANY ||--o{ LEAD : has
  COMPANY ||--o{ ACTIVITY : generates
  COMPANY ||--o{ TASK : relates
  CONTACT ||--o{ LEAD : "primary contact"
  CAMPAIGN ||--o{ CAMPAIGNACCOUNT : targets
  COMPANY ||--o{ CAMPAIGNACCOUNT : "targeted by"
  CAMPAIGN ||--o{ LEAD : attributes
  LEAD ||--o{ TASK : follow-up
```

## Collections

| Collection | Key fields | Notes |
| --- | --- | --- |
| `users` | firstName, lastName, email (unique), password (bcrypt, `select:false`), role, isActive | Roles: admin, sales_manager, sales_rep, marketing_manager |
| `companies` | name, industry, location, size, status, intentScore (0-100), intentBreakdown, assignedTo, archived | Indexed on name, industry, intentScore, assignedTo |
| `contacts` | firstName, lastName, email, phone, designation, company | One company has many contacts |
| `leads` | title, company, contact, assignedTo, source, status, dealValue, followUpDate, notes[] | Status enum: New → Contacted → Qualified → Proposal → Negotiation → Converted / Lost |
| `activities` | company, visitorId, sessionId, eventType, page, score, metadata, occurredAt, dedupeKey (unique) | Unique `dedupeKey` prevents duplicate event processing |
| `campaigns` | name, targetIndustry, targetLocation, minIntentScore, targetSize[], startDate, endDate, status, createdBy | Audience = filters over companies |
| `campaign_accounts` | campaign, company, status, enquiries, convertedLeads | Unique compound index on campaign + company |
| `tasks` | title, assignedTo, company, lead, dueDate, priority, status | Overdue is a computed virtual, not stored |
| `notifications` | user, type, title, message, link, read | Emitted over Socket.IO to `user:{id}` room |

## Intent scoring rules (configurable in `backend/services/intentScoringService.js`)

| Event | Points |
| --- | --- |
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated visit (new session) | +10 |

Rules: one contribution per event type per session, total capped at 100.
Classification: 0–39 Low, 40–69 Medium, 70–100 High. Crossing 70 creates a
`high_intent` notification for the account owner, admins and sales managers.

## Local run

```bash
npm run setup          # install backend + frontend dependencies
npm run build          # build the React app
npm start              # Express + Socket.IO on http://localhost:3000
```

`MONGODB_URI` empty → bundled in-memory MongoDB (demo mode, reseeded on boot).
Set `MONGODB_URI` to a MongoDB Atlas connection string for durable data.
