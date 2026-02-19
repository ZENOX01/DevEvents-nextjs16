import mongoose, { type Mongoose } from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGODB_URI environment variable in .env.local"
  );
}

// After the guard above, MONGODB_URI is guaranteed to be a non-empty string.
// We cast it explicitly so TypeScript's strict mode accepts it as `string`
// rather than `string | undefined` when passed to `mongoose.connect()`.
const uri: string = MONGODB_URI;

/**
 * Describes the shape of the cached Mongoose connection object
 * stored on the global object to persist across hot reloads in development.
 */
interface MongooseCache {
  /** The active Mongoose connection instance, or null if not yet connected. */
  conn: Mongoose | null;
  /** The pending connection promise, or null if no connection is in progress. */
  promise: Promise<Mongoose> | null;
}

/**
 * Extend the NodeJS global type to include our custom `mongoose` cache property.
 * This prevents TypeScript from complaining about an unknown property on `global`.
 */
declare global {
  // eslint-disable-next-line no-var
  var mongoose: MongooseCache | undefined;
}

/**
 * Use the cached connection if it exists, otherwise initialise a new cache entry.
 * In production, `global.mongoose` is always undefined at cold-start, so a fresh
 * connection is created. In development, Next.js hot-reloads modules frequently,
 * so we persist the connection on `global` to avoid exhausting the connection pool.
 */
const cached: MongooseCache = global.mongoose ?? { conn: null, promise: null };

// Persist the cache object on `global` so it survives hot reloads in development.
global.mongoose = cached;

/**
 * Connects to MongoDB using Mongoose and returns the active connection.
 * Subsequent calls return the cached connection without opening a new one.
 *
 * @returns A promise that resolves to the active Mongoose instance.
 */
async function connectToDatabase(): Promise<Mongoose> {
  // Return the existing connection immediately if one is already established.
  if (cached.conn) {
    return cached.conn;
  }

  // If no connection attempt is in progress, start one and cache the promise.
  // This prevents multiple simultaneous calls from each opening their own connection.
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      // Keeps the connection alive by sending periodic pings to the server.
      serverSelectionTimeoutMS: 5000,
      // Maximum number of sockets the driver will keep open for this connection.
      maxPoolSize: 10,
    });
  }

  try {
    // Await the in-progress (or newly started) connection promise.
    cached.conn = await cached.promise;
  } catch (error) {
    // Reset the cached promise on failure so the next call can retry cleanly.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectToDatabase;
