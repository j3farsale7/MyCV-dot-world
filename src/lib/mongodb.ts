// src/lib/mongodb.ts
import dns, { promises as dnsPromises } from 'node:dns';
import { MongoClient, ServerApiVersion } from 'mongodb';

const forcedDnsServers = ['1.1.1.1', '8.8.8.8'];
let cachedClient: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;
let dnsConfigured = false;

function configureDns() {
  if (process.env.VERCEL === '1' || dnsConfigured) {
    return;
  }
  dns.setServers(forcedDnsServers);
  dnsPromises.setServers(forcedDnsServers);
  dnsConfigured = true;
}

async function verifySrvRecord(uri: string) {
  if (!uri.startsWith('mongodb+srv://')) {
    return;
  }
  const hostname = uri
    .replace('mongodb+srv://', '')
    .replace(/^.*?@/, '')
    .split('/')[0]
    ?.split('?')[0];
  if (!hostname) {
    return;
  }
  await dnsPromises.resolveSrv(`_mongodb._tcp.${hostname}`);
}

function getMongoUri() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('Missing MONGODB_URI environment variable.');
  }
  return mongoUri;
}

export function getMongoDatabaseName() {
  const name = process.env.MONGODB_DB;
  if (process.env.VERCEL_ENV === 'preview' && !name?.trim()) {
    throw new Error('Preview requires an explicit MONGODB_DB.');
  }
  return name || 'myCV';
}

export async function getMongoClient() {
  if (cachedClient) {
    return cachedClient;
  }

  if (!clientPromise) {
    getMongoDatabaseName();
    configureDns();
    const mongoUri = getMongoUri();
    
    clientPromise = verifySrvRecord(mongoUri)
      .catch(() => {
        console.error('MongoDB SRV resolution failed.');
      })
      .then(async () => {
        // Point 3: Add connection & socket timeouts to fail fast instead of hanging
        const client = new MongoClient(mongoUri, {
          serverApi: {
            version: ServerApiVersion.v1,
            strict: false,
            deprecationErrors: true,
          },
          connectTimeoutMS: 5000,
          socketTimeoutMS: 8000,
          serverSelectionTimeoutMS: 5000,
        });
        try {
          await client.connect();
        } catch (error) {
          await client.close().catch(() => {});
          throw error;
        }
        cachedClient = client;
        return client;
      })
      .catch((error) => {
        clientPromise = null;
        throw error;
      });
  }

  return clientPromise;
}

/**
 * Compatibility export for old code and adapters that expect a Promise<MongoClient>.
 */
export function getMongoClientPromise() {
  return getMongoClient();
}

export async function getMongoDb() {
  const client = await getMongoClient();
  return client.db(getMongoDatabaseName());
}