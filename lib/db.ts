// lib/db.ts — Mongoose-backed data layer (V1)
// Same method names as before, now async. Returns plain objects with `id`
// (mapped from _id) so routes/frontend keep working unchanged.
import { Types } from 'mongoose'
import { dbConnect } from './mongodb'
import { Business, Customer, StampRequest, OtpSession, type IPendingBusiness } from './models'

type Doc = Record<string, any>

function ser(doc: any): Doc | null {
  if (!doc) return null
  const o: any = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
  o.id = o._id?.toString()
  delete o._id
  delete o.__v
  for (const k of Object.keys(o)) {
    if (o[k] instanceof Types.ObjectId) o[k] = o[k].toString()
  }
  return o
}

const isId = (v: string) => typeof v === 'string' && Types.ObjectId.isValid(v)
const normEmail = (e: string) => e.trim().toLowerCase()
const TEN_MIN = 10 * 60 * 1000

// Capture day-of-week / hour in IST at write time (businesses are in India).
function istParts(d = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(d)
  const wk = parts.find(p => p.type === 'weekday')?.value || 'Sun'
  const hourStr = parts.find(p => p.type === 'hour')?.value || '0'
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
  let hour = parseInt(hourStr, 10); if (hour === 24) hour = 0
  return { dayOfWeek: map[wk] ?? 0, hourOfDay: hour }
}

export const db = {
  // ── Businesses ──
  async createBusiness(data: any): Promise<Doc> {
    await dbConnect()
    const doc = await Business.create({ ...data, email: normEmail(data.email) })
    return ser(doc)!
  },
  async findBusinessByPhone(phone: string): Promise<Doc | null> {
    await dbConnect()
    return ser(await Business.findOne({ phone }).lean())
  },
  async findBusinessByEmail(email: string): Promise<Doc | null> {
    await dbConnect()
    return ser(await Business.findOne({ email: normEmail(email) }).lean())
  },
  async findBusinessByEmailOrPhone(identifier: string): Promise<Doc | null> {
    await dbConnect()
    const id = identifier.trim()
    if (id.includes('@')) return ser(await Business.findOne({ email: normEmail(id) }).lean())
    return ser(await Business.findOne({ phone: id }).lean())
  },
  async findBusinessById(id: string): Promise<Doc | null> {
    if (!isId(id)) return null
    await dbConnect()
    return ser(await Business.findById(id).lean())
  },
  async updateBusiness(id: string, data: any): Promise<Doc | null> {
    if (!isId(id)) return null
    await dbConnect()
    return ser(await Business.findByIdAndUpdate(id, data, { new: true }).lean())
  },

  // ── Customers ──
  async findOrCreateCustomer(phone: string, businessId: string, name?: string): Promise<Doc> {
    await dbConnect()
    const doc = await Customer.findOneAndUpdate(
      { businessId, phone },
      { $setOnInsert: { businessId, phone, name, firstVisitAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean()
    return ser(doc)!
  },
  async findCustomerByPhone(phone: string, businessId: string): Promise<Doc | null> {
    await dbConnect()
    return ser(await Customer.findOne({ phone, businessId }).lean())
  },
  async findCustomerById(id: string): Promise<Doc | null> {
    if (!isId(id)) return null
    await dbConnect()
    return ser(await Customer.findById(id).lean())
  },
  async getBusinessCustomers(businessId: string): Promise<Doc[]> {
    await dbConnect()
    const list = await Customer.find({ businessId }).sort({ lastVisit: -1, createdAt: -1 }).lean()
    return list.map(c => ser(c)!)
  },
  async updateCustomer(id: string, data: any): Promise<Doc | null> {
    if (!isId(id)) return null
    await dbConnect()
    return ser(await Customer.findByIdAndUpdate(id, data, { new: true }).lean())
  },

  // ── Stamp / redeem requests (shared event table) ──
  // `data.type` is 'stamp' (default) or 'redeem' — see IStampRequest in models.ts.
  async createStampRequest(data: any): Promise<Doc> {
    await dbConnect()
    // Cancel any existing pending request for this customer (of either type —
    // a customer should only ever have one open ask at a time).
    await StampRequest.updateMany(
      { customerId: data.customerId, status: 'pending' },
      { status: 'rejected', resolvedAt: new Date() }
    )
    const { dayOfWeek, hourOfDay } = istParts()
    const doc = await StampRequest.create({ ...data, dayOfWeek, hourOfDay })
    return ser(doc)!
  },
  async getPendingRequests(businessId: string): Promise<Doc[]> {
    await dbConnect()
    // Returns BOTH stamp and redeem requests — callers split by `type`.
    const list = await StampRequest.find({ businessId, status: 'pending' }).sort({ createdAt: -1 }).lean()
    return list.map(r => ser(r)!)
  },
  async resolveStampRequest(id: string, status: 'approved' | 'rejected', billAmount?: number): Promise<Doc | null> {
    if (!isId(id)) return null
    await dbConnect()
    const update: any = { status, resolvedAt: new Date() }
    if (billAmount !== undefined) update.billAmount = billAmount
    return ser(await StampRequest.findByIdAndUpdate(id, update, { new: true }).lean())
  },
  /** Same lifecycle as resolveStampRequest, but for type:'redeem' docs — keeps
   *  `savedAmount` a distinct field from a stamp request's `billAmount`. */
  async resolveRedeemRequest(id: string, status: 'approved' | 'rejected', savedAmount?: number): Promise<Doc | null> {
    if (!isId(id)) return null
    await dbConnect()
    const update: any = { status, resolvedAt: new Date() }
    if (savedAmount !== undefined) update.savedAmount = savedAmount
    return ser(await StampRequest.findByIdAndUpdate(id, update, { new: true }).lean())
  },
  async getRecentActivity(businessId: string, limit = 20): Promise<Doc[]> {
    await dbConnect()
    const list = await StampRequest.find({ businessId, status: { $ne: 'pending' } })
      .sort({ resolvedAt: -1, createdAt: -1 }).limit(limit).lean()
    return list.map(r => ser(r)!)
  },
  async findPendingRequest(customerId: string): Promise<Doc | null> {
    await dbConnect()
    // A customer only ever has one open request (stamp OR redeem) — see
    // createStampRequest, which auto-cancels the prior one.
    return ser(await StampRequest.findOne({ customerId, status: 'pending' }).lean())
  },
  async getCustomerHistory(customerId: string, limit = 30): Promise<Doc[]> {
    await dbConnect()
    const list = await StampRequest.find({ customerId, status: { $ne: 'pending' } })
      .sort({ resolvedAt: -1, createdAt: -1 }).limit(limit).lean()
    return list.map(r => ser(r)!)
  },
  async getCustomerAllBusinesses(phone: string): Promise<Doc[]> {
    await dbConnect()
    const customers = await Customer.find({ phone }).sort({ lastVisit: -1, createdAt: -1 }).lean()
    const bizIds = customers.map(c => c.businessId)
    const bizList = await Business.find({ _id: { $in: bizIds } }).lean()
    const bizMap = new Map(bizList.map(b => [String(b._id), ser(b)]))
    return customers.map(c => ({ ...ser(c)!, business: bizMap.get(String(c.businessId)) || undefined }))
  },
  async getTotalSaved(customerId: string): Promise<number> {
    await dbConnect()
    const c = await Customer.findById(customerId).lean()
    return (c as any)?.totalSaved || 0
  },

  // ── OTP: WhatsApp (customer) ──
  async createOtp(phone: string, role: 'business' | 'customer', businessId?: string): Promise<Doc> {
    await dbConnect()
    await OtpSession.deleteMany({ channel: 'whatsapp', phone, role })
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const doc = await OtpSession.create({
      channel: 'whatsapp', phone, otp, role,
      businessId: businessId && isId(businessId) ? businessId : undefined,
      expiresAt: new Date(Date.now() + TEN_MIN),
    })
    return ser(doc)!
  },
  async verifyOtp(phone: string, otp: string, role: 'business' | 'customer'): Promise<Doc | null> {
    await dbConnect()
    return ser(await OtpSession.findOneAndUpdate(
      { channel: 'whatsapp', phone, otp, role, verified: false, expiresAt: { $gt: new Date() } },
      { verified: true }, { new: true }
    ).lean())
  },

  // ── OTP: Email (business registration) ──
  async createEmailOtp(email: string, pending: IPendingBusiness, role: 'business' | 'customer' = 'business'): Promise<Doc> {
    await dbConnect()
    const mail = normEmail(email)
    await OtpSession.deleteMany({ channel: 'email', email: mail, role })
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const doc = await OtpSession.create({
      channel: 'email', email: mail, otp, role, pending,
      expiresAt: new Date(Date.now() + TEN_MIN),
    })
    return ser(doc)!
  },
  async verifyEmailOtp(email: string, otp: string, role: 'business' | 'customer' = 'business'): Promise<Doc | null> {
    await dbConnect()
    return ser(await OtpSession.findOneAndUpdate(
      { channel: 'email', email: normEmail(email), otp, role, verified: false, expiresAt: { $gt: new Date() } },
      { verified: true }, { new: true }
    ).lean())
  },
}

/** Strip the password hash before sending a business to any client. */
export function toPublicBusiness(b: any) {
  if (!b) return b
  const { passwordHash: _omit, ...rest } = b
  return rest
}