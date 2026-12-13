import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import { DescribeTableCommand, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  QueryCommand,
  GetCommand,
} from '@aws-sdk/lib-dynamodb';

const app = express();
app.use(cors());
app.use(express.json());

const TABLE_NAME = process.env.DYNAMODB_TABLE || 'safety-alerts';

// Points to Floci/local DynamoDB in development, and live AWS in production
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  ...(process.env.NODE_ENV !== 'production' && {
    endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:4566', // Update port if Floci uses 8000 or 4566
    credentials: {
      accessKeyId: 'fakeMyKeyId',
      secretAccessKey: 'fakeSecretAccessKey',
    },
  }),
});

const docClient = DynamoDBDocumentClient.from(client);

/**
 * Healthcheck
 */
app.get('/liveness', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/readiness', async (req: Request, res: Response) => {
  try {
    await client.send(new DescribeTableCommand({ TableName: TABLE_NAME }));
    res.status(200).json({
      status: 'ok',
      database: 'reachable',
      table: TABLE_NAME,
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({
      status: 'error',
      database: 'unreachable',
    });
  }
});

/**
 * 1. GET /alerts?since=2026-12-12T22:25:23.591507+00:00
 * Queries CreatedAtIndex to return all alerts, or only alerts newer than `since`.
 */
app.get('/alerts', async (req: Request, res: Response) => {
  try {
    const since = req.query.since as string | undefined;

    const command = new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: 'CreatedAtIndex',
      KeyConditionExpression: since
        ? 'feed_group = :fg AND created_at > :since'
        : 'feed_group = :fg',
      ExpressionAttributeValues: {
        ':fg': 'ALL_ALERTS',
        ...(since && { ':since': since }),
      },
      ScanIndexForward: false, // Newest alerts first
    });

    const response = await docClient.send(command);
    res.json(response.Items || []);
  } catch (error) {
    console.error('Error querying alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

/**
 * 2. GET /alerts/:id
 * Fetches a single alert directly by its Primary Key (alert_id).
 */
app.get('/alerts/:id', async (req: Request, res: Response) => {
  try {
    const command = new GetCommand({
      TableName: TABLE_NAME,
      Key: {
        alert_id: req.params.id,
      },
    });

    const response = await docClient.send(command);
    if (!response.Item) {
      return res.status(404).json({ error: 'Alert not found' });
    }
    res.json(response.Item);
  } catch (error) {
    console.error('Error fetching alert:', error);
    res.status(500).json({ error: 'Failed to fetch alert' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Lumina backend running on http://localhost:${PORT}`);
});
