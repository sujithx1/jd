# Build a Lightweight Job Aggregator Web Application

## Project Overview

Create a lightweight job aggregator web application that allows users to search jobs from multiple job portals in one place.

The platform is NOT a job portal and should NOT store job postings.

It should aggregate jobs from multiple sources and redirect users to the original job portal when they click Apply.

Examples of job sources:

* Indeed
* LinkedIn Jobs
* Naukri
* Foundit (Monster)
* Glassdoor
* Wellfound
* RemoteOK
* Cutshort
* Internshala
* Greenhouse
*  Lever
* Workday
* Ashby
* SmartRecruiters
* Taleo
* iCIMS
Also discover jobs directly from company career pages.

## Core Features

### 1. Multi-Location Search

Users can select multiple locations.

Examples:

* Kerala
* Bangalore
* Chennai
* Hyderabad
* Remote

Store locations as an array.

Example:

```json
{
  "locations": [
    "Kerala",
    "Bangalore",
    "Remote"
  ]
}
```

---

### 2. Skill-Based Job Search

Search by:

* Node.js
* React.js
* Java
* Python
* AWS
* DevOps

Support multiple skills.

Example:

```json
{
  "skills": [
    "Node.js",
    "MongoDB",
    "Express"
  ]
}
```

---

### 3. Posted Date Filters

Support:

* Last 24 Hours
* Last 3 Days
* Last 7 Days
* Last 2 Weeks
* Last 1 Month

---

### 4. Sort Jobs

Allow sorting by:

* Newest First
* Oldest First

Based on:

```text
created_at
posted_date
```

---

### 5. Resume Upload

Allow users to upload:

* PDF
* DOCX

Store file path securely.

Future enhancement:

* Resume parsing
* Auto skill extraction

---

### 6. User Profile

Fields:

```json
{
  "name": "",
  "email": "",
  "phone": "",
  "total_experience": 0
}
```

---

### 7. Experience Section

Users can add multiple experiences.

```json
{
  "company_name": "",
  "designation": "",
  "start_month": "",
  "start_year": "",
  "end_month": "",
  "end_year": "",
  "currently_working": false
}
```

If currently_working = true:

Hide end date fields.

---

### 8. Job Notifications

Allow users to create job alerts.

Example:

```json
{
  "keyword": "Node.js",
  "locations": ["Kerala"],
  "experience": 1,
  "posted_within": "24_hours"
}
```

Notification methods:

* Email
* In-App Notifications

---

### 9. Unified Job Search Engine

Users should be able to search:

Example:

Keyword: Node.js

Experience: 1 Year

Location: Kerala

Posted Within: 24 Hours

The system should fetch jobs from all supported sources and merge results into one list.

Normalized Job Model:

```json
{
  "title": "",
  "company": "",
  "location": "",
  "experience": "",
  "salary": "",
  "posted_date": "",
  "source": "",
  "source_url": "",
  "logo": ""
}
```

---

## Pages

### Home Page

Search bar

Filters:

* Skills
* Experience
* Locations
* Posted Date

Recent searches

---

### Search Results Page

Job Cards

Display:

* Job Title
* Company
* Location
* Experience
* Posted Date
* Source

Buttons:

* View Job
* Apply

Apply redirects to source_url

---

### Profile Page

Basic Details

Experience Details

Resume Upload

Saved Searches

Notification Settings

---

### Notification Page

View:

* New Jobs
* Recent Alerts
* Recommended Jobs

---

## Recommended Tech Stack
# Tech Stack

## Frontend

### Framework

* Next.js 15
* TypeScript

### UI

* TailwindCSS
* Shadcn UI

### State Management

* Zustand

### Data Fetching

* TanStack Query

### Form Handling

* React Hook Form
* Zod Validation

### Tables

* TanStack Table

### Icons

* Lucide React

### Charts

* Recharts

---

## Backend

### Runtime

* Bun

### Framework

* Hono

### Language

* TypeScript

### API Style

* REST API

### Validation

* Zod

### Authentication

* JWT Access Token
* Refresh Token
* HttpOnly Cookies

### Password Hashing

* Argon2

---

## Database

### Primary Database

* PostgreSQL

### ORM

* Drizzle ORM

### Migration Tool

* Drizzle Kit

### Database Hosting

* Neon PostgreSQL (Free Tier)

---

## Storage

### File Storage

* Supabase Storage

### Supported Files

* Resume Upload (PDF, DOCX)
* Profile Documents

### Notes

* Do NOT use AWS S3
* Use Supabase Public/Private Buckets

---

## Cache

### Redis

* Upstash Redis

### Usage

* Search Cache
* Session Cache
* Job Aggregation Cache
* Notification Queue

---

## Search Engine

### MVP

* PostgreSQL Full Text Search

### Future

* Meilisearch

---

## Background Jobs

### Queue

* BullMQ

### Redis Provider

* Upstash Redis

### Jobs

* Job Aggregation
* Notification Processing
* Resume Processing
* Company Career Crawling

---

## Email Service

### Provider

* Resend

### Usage

* Email Verification
* Password Reset
* Job Alerts
* Notifications

---

## Resume Processing

### Libraries

* pdf-parse
* mammoth

### Features

* Resume Parsing
* Skill Extraction
* Experience Extraction

---

## Monitoring

### Error Tracking

* Sentry

### Logging

* Pino

---

## Testing

### Backend

* Vitest

### Frontend

* React Testing Library

### E2E

* Playwright

---

## Deployment

### Frontend

* Vercel

### Backend

* Railway

### Database

* Neon PostgreSQL

### Storage

* Supabase Storage

### Cache

* Upstash Redis

---

# Final Stack Summary

| Layer            | Technology          |
| ---------------- | ------------------- |
| Frontend         | Next.js 15          |
| Language         | TypeScript          |
| Styling          | TailwindCSS         |
| UI Components    | Shadcn UI           |
| State Management | Zustand             |
| Data Fetching    | TanStack Query      |
| Backend          | Bun + Hono          |
| API              | REST                |
| Validation       | Zod                 |
| Authentication   | JWT + Refresh Token |
| Database         | PostgreSQL          |
| ORM              | Drizzle ORM         |
| Storage          | Supabase Storage    |
| Cache            | Upstash Redis       |
| Search           | PostgreSQL FTS      |
| Queue            | BullMQ              |
| Email            | Resend              |
| Monitoring       | Sentry              |
| Frontend Hosting | Vercel              |
| Backend Hosting  | Railway             |
| Database Hosting | Neon                |


## Architecture

Frontend → API Gateway

API Gateway → Job Aggregator Service

Job Aggregator Service → Multiple Job Sources

Job Aggregator Service → PostgreSQL

Job Aggregator Service → Redis Cache

---

## Important Notes

* Lightweight UI
* Mobile Responsive
* Fast Search
* Clean Architecture
* Modular Code Structure
* Pagination
* Infinite Scroll
* SEO Friendly
* Dark Mode Support
* Secure Resume Upload

Generate:

1. Complete database schema
2. API design
3. Folder structure
4. Backend architecture
5. Frontend architecture
6. Search optimization strategy
7. Notification architecture
8. Deployment architecture
9. Future scalability plan
