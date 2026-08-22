// lib/models.ts — V1 schema (Business, Customer, StampRequest, OtpSession)
import { Schema, model, models, type Model, type Types } from 'mongoose'

/* ───────────────────────────── Business ─────────────────────────────
   Auth + loyalty config + a few denormalized platform/churn signals. */
export interface IBusiness {
  _id: Types.ObjectId
  name: string
  ownerName: string
  email: string
  phone: string
  passwordHash: string
  businessType?: string
  emailVerified: boolean
  address?: string
  city?: string
  stampGoal: number
  minAmount: number
  rewardText: string
  // Platform analytics (Layer 2)
  plan: 'free' | 'growth' | 'pro'
  lastScanAt?: Date
  totalScansAllTime: number
  createdAt: Date
  updatedAt: Date
}

const BusinessSchema = new Schema<IBusiness>(
  {
    name: { type: String, required: true, trim: true },
    ownerName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    businessType: { type: String, trim: true },
    emailVerified: { type: Boolean, default: false },
    address: String,
    city: String,
    stampGoal: { type: Number, default: 3 },
    minAmount: { type: Number, default: 200 },
    rewardText: { type: String, default: '₹200 off your next bill' },
    plan: { type: String, enum: ['free', 'growth', 'pro'], default: 'free' },
    lastScanAt: Date,
    totalScansAllTime: { type: Number, default: 0 },
  },
  { timestamps: true }
)

/* ───────────────────────────── Customer ─────────────────────────────
   One row per (business, phone). A phone can be a customer at many shops. */
export interface ICustomer {
  _id: Types.ObjectId
  businessId: Types.ObjectId
  phone: string
  name?: string
  stamps: number
  totalVisits: number
  redeemed: number
  totalSpend: number      // sum of approved bill amounts (powers spend metrics)
  totalSaved: number      // sum of reward value redeemed
  firstVisitAt?: Date     // for return-rate / cohort analysis
  lastVisit?: Date
  createdAt: Date
  updatedAt: Date
}

const CustomerSchema = new Schema<ICustomer>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    phone: { type: String, required: true },
    name: String,
    stamps: { type: Number, default: 0 },
    totalVisits: { type: Number, default: 0 },
    redeemed: { type: Number, default: 0 },
    totalSpend: { type: Number, default: 0 },
    totalSaved: { type: Number, default: 0 },
    firstVisitAt: Date,
    lastVisit: Date,
  },
  { timestamps: true }
)
CustomerSchema.index({ businessId: 1, phone: 1 }, { unique: true })

/* ────────────────────────── StampRequest ────────────────────────────
   THE event table — every scan (and every redeem request) creates one row.
   Source of truth for nearly every metric. dayOfWeek/hourOfDay/billAmount
   captured at write time so V2/V3 time + revenue charts work without
   backfilling.

   `type` distinguishes two different customer actions that share this same
   pending → approved/rejected lifecycle:
     - 'stamp'  (default, back-compat with every existing document): a scan
       requesting a stamp for a purchase. Resolved with `billAmount`.
     - 'redeem': a request to redeem the unlocked reward. Resolved with
       `savedAmount` once the business approves it. */
export interface IStampRequest {
  _id: Types.ObjectId
  businessId: Types.ObjectId
  customerId: Types.ObjectId
  customerPhone: string
  customerName?: string
  status: 'pending' | 'approved' | 'rejected'
  type: 'stamp' | 'redeem'
  billAmount?: number
  savedAmount?: number
  dayOfWeek: number   // 0=Sun … 6=Sat
  hourOfDay: number   // 0 … 23
  createdAt: Date
  resolvedAt?: Date
  updatedAt: Date
}

const StampRequestSchema = new Schema<IStampRequest>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerPhone: { type: String, required: true },
    customerName: String,
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    type: { type: String, enum: ['stamp', 'redeem'], default: 'stamp' },
    billAmount: Number,
    savedAmount: Number,
    dayOfWeek: { type: Number, min: 0, max: 6 },
    hourOfDay: { type: Number, min: 0, max: 23 },
    resolvedAt: Date,
  },
  { timestamps: true }
)
// Dashboard queries: pending list, scans-today, weekly chart, rejection rate
StampRequestSchema.index({ businessId: 1, status: 1, createdAt: -1 })
StampRequestSchema.index({ businessId: 1, createdAt: 1 })

/* ───────────────────────────── OtpSession ───────────────────────────
   Email OTP (business register) + WhatsApp OTP (customer scan).
   TTL index auto-deletes expired codes. */
export interface IPendingBusiness {
  name: string
  ownerName: string
  email: string
  phone: string
  passwordHash: string
  businessType?: string
}
export interface IOtpSession {
  _id: Types.ObjectId
  channel: 'email' | 'whatsapp'
  email?: string
  phone?: string
  otp: string
  role: 'business' | 'customer'
  businessId?: Types.ObjectId
  pending?: IPendingBusiness
  verified: boolean
  expiresAt: Date
  createdAt: Date
}

const OtpSessionSchema = new Schema<IOtpSession>(
  {
    channel: { type: String, enum: ['email', 'whatsapp'], required: true },
    email: String,
    phone: String,
    otp: { type: String, required: true },
    role: { type: String, enum: ['business', 'customer'], required: true },
    businessId: { type: Schema.Types.ObjectId, ref: 'Business' },
    pending: {
      name: String, ownerName: String, email: String, phone: String, passwordHash: String, businessType: String,
    },
    verified: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)
OtpSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }) // auto-purge expired
OtpSessionSchema.index({ channel: 1, email: 1, role: 1 })
OtpSessionSchema.index({ channel: 1, phone: 1, role: 1 })

/* ────────────────────────────── DemoRequest ──────────────────────────
   Demo booking requests from business owners interested in a demo. */
export interface IDemoRequest {
  _id: Types.ObjectId
  businessName: string
  ownerName: string
  mobile: string
  status: 'new' | 'contacted' | 'demo_booked' | 'closed'
  notes: string
  createdAt: Date
  contactedAt?: Date
  updatedAt: Date
}

const DemoRequestSchema = new Schema<IDemoRequest>(
  {
    businessName: { type: String, required: true, trim: true },
    ownerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true },
    status: { type: String, enum: ['new', 'contacted', 'demo_booked', 'closed'], default: 'new' },
    notes: { type: String, default: '' },
    contactedAt: Date,
  },
  { timestamps: true }
)
DemoRequestSchema.index({ status: 1, createdAt: -1 })
DemoRequestSchema.index({ mobile: 1 }, { unique: true })

/* Model guards prevent "OverwriteModelError" during dev hot-reload / serverless reuse */
export const Business: Model<IBusiness> = models.Business || model<IBusiness>('Business', BusinessSchema)
export const Customer: Model<ICustomer> = models.Customer || model<ICustomer>('Customer', CustomerSchema)
export const StampRequest: Model<IStampRequest> = models.StampRequest || model<IStampRequest>('StampRequest', StampRequestSchema)
export const OtpSession: Model<IOtpSession> = models.OtpSession || model<IOtpSession>('OtpSession', OtpSessionSchema)
export const DemoRequest: Model<IDemoRequest> = models.DemoRequest || model<IDemoRequest>('DemoRequest', DemoRequestSchema)