# Lumina Backend API

A RESTful safety alerts API built with [Node.js](https://nodejs.org), [Express.js](https://expressjs.com), TypeScript, and AWS DynamoDB.

## Prerequisites

- [Node.js](https://nodejs.org) (v18 or higher)
- npm (comes with Node.js)
- Local DynamoDB instance (e.g., Floci or LocalStack) for development, or an AWS account with DynamoDB configured for production

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

<!-- 3. Configure environment variables:
   Create a `.env` file in the root directory. In development (`NODE_ENV !== 'production'`), the app automatically connects to your local DynamoDB endpoint using mock credentials.

   ```env
   PORT=3000
   NODE_ENV=development
   AWS_REGION=us-east-1
   DYNAMODB_TABLE=safety-alerts
   DYNAMODB_ENDPOINT=http://localhost:4566
   ``` -->

   *Note: When `NODE_ENV=production`, `DYNAMODB_ENDPOINT` is ignored and standard AWS IAM credentials/roles are used.*

## Running the Server

- **Development mode**:
  ```bash
  npm run dev
  ```
- **Production mode**:
  ```bash
    node src/index.ts 
  ```

The server will start at `http://localhost:3000`.

## DynamoDB Schema Requirements

Ensure your `safety-alerts` table includes:
- **Primary Key (Partition Key):** `alert_id` (String)
- **Global Secondary Index (`CreatedAtIndex`):**
  - **Partition Key:** `feed_group` (String) — expects `'ALL_ALERTS'`
  - **Sort Key:** `created_at` (String, ISO-8601 timestamp)

## API Endpoints

| Method | Endpoint | Query / Path Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/alerts` | `?since=<ISO_TIMESTAMP>` (optional) | Returns all alerts ordered newest first, or only alerts created after `since`. |
| `GET` | `/alerts/:id` | `:id` (`alert_id`) | Retrieves a single safety alert by its primary key (`alert_id`). |

### Example Requests

#### 1. Get Recent Alerts
```bash
curl "http://localhost:3000/alerts?since=2026-12-12T22:25:23.591507+00:00"
```

**Response (`200 OK`):**
```json
[
  {
    "alert_id": "006-2020",
    "feed_group": "ALL_ALERTS",
    "created_at": "2026-12-12T22:26:07.592163+00:00",
    "recalling_firm": "Maria Machuca",
    "product_description": {
      "company_name": "UNKNOWN",
      "product_name": "UNKNOWN",
      "identifiers": "UNKNOWN"
    },
    "recall_reason": "Misbranding, Unreported Allergens",
    "classification": "High - Class I",
    "status": "Closed Recall",
    "parsed_date": "2020-02-08",
    "dist_location": "Illinois, Iowa, Kansas, Minnesota, Missouri, South Dakota, Wisconsin",
    "source_agency": "USDA",
    "info_url": "http://www.fsis.usda.gov/recalls-alerts/family-traditions-meat-company-recalls-ready-eat-meat-stick-products-due-misbranding"
  },
  ...
]
```

#### 2. Get Single Alert by ID
```bash
curl "http://localhost:3000/alerts/006-2020"
```

**Response (`200 OK`):**
```json
{
  "alert_id": "006-2020",
  "feed_group": "ALL_ALERTS",
  "created_at": "2026-12-12T22:26:07.592163+00:00",
  "recalling_firm": "Maria Machuca",
  "product_description": {
    "company_name": "UNKNOWN",
    "product_name": "UNKNOWN",
    "identifiers": "UNKNOWN"
  },
  "recall_reason": "Misbranding, Unreported Allergens",
  "classification": "High - Class I",
  "status": "Closed Recall",
  "parsed_date": "2020-02-08",
  "dist_location": "Illinois, Iowa, Kansas, Minnesota, Missouri, South Dakota, Wisconsin",
  "source_agency": "USDA",
  "info_url": "http://www.fsis.usda.gov/recalls-alerts/family-traditions-meat-company-recalls-ready-eat-meat-stick-products-due-misbranding"
}
```

**Error Response (`404 Not Found`):**
```json
{
  "error": "Alert not found"
}
```