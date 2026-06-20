// lib/mongodb.ts
// Cached Mongoose connection — required on serverless (Vercel) so we don't
// open a new pool on every function invocation.
import mongoose from 'mongoose'

const MONGODB_URI = process.env.MONGODB_URI
if (!MONGODB_URI) {
  throw new Error('Missing MONGODB_URI environment variable')
}

interface Cached { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cached: Cached = (global as any)._mongoose
if (!cached) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cached = (global as any)._mongoose = { conn: null, promise: null }
}

export async function dbConnect(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI as string, { bufferCommands: false })
  }
  cached.conn = await cached.promise
  return cached.conn
}