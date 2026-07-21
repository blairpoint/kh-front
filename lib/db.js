import mongoose from 'mongoose';
import pg from 'pg';
import crypto from 'crypto';

const { Pool } = pg;

const isPostgres = () => {
  const dbType = (process.env.DB_TYPE || '').toLowerCase();
  return dbType === 'postgres' || dbType === 'postgresql';
};

// --- MONGODB IMPLEMENTATION ---
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://kohartist_app:LAoBM7+uoiRvFFZ+iP5HFseH@127.0.0.1:27017/kohartist?authSource=kohartist';

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectToDatabaseMongo() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

const ArtistSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  artistName: { type: String, trim: true },
  password: { type: String },
  uniqueCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
  totalTips: { type: Number, default: 0 },
  tipCount: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: false },
  verificationToken: { type: String },
  tokenExpiry: { type: Date },
  liveStatus: { type: String, default: 'Offline' },
  activeEvent: { type: String, default: null }
});

export const ArtistMongo = mongoose.models.Artist || mongoose.model('Artist', ArtistSchema);


// --- POSTGRESQL IMPLEMENTATION ---
let pool = null;

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL || "postgres://kohartist:abc123@localhost:5432/kohartist";
    pool = new Pool({
      connectionString,
    });
  }
  return pool;
}

export async function connectToDatabasePostgres() {
  const p = getPool();
  await p.query('SELECT 1;');
  return p;
}

class ArtistDocument {
  constructor(row = {}) {
    this._id = row.id || null;
    this.id = row.id || null;
    
    this._email = row.email || row.contact || '';
    this._artistName = row.name || '';
    this._password = row.password || '';
    this._uniqueCode = row.artist_code || '';
    this._totalTips = Number(row.total_tips || 0);
    this._tipCount = Number(row.tip_count || 0);
    this._isVerified = row.is_verified || false;
    this._verificationToken = row.verification_token || '';
    this._tokenExpiry = row.token_expiry || null;
    this._liveStatus = row.live_status || 'Offline';
    this._activeEvent = row.active_event || null;
    
    this._isNew = !row.id;
  }

  get email() { return this._email; }
  set email(val) { this._email = val ? val.toLowerCase().trim() : ''; }

  get artistName() { return this._artistName; }
  set artistName(val) { this._artistName = val ? val.trim() : ''; }

  get password() { return this._password; }
  set password(val) { this._password = val; }

  get uniqueCode() { return this._uniqueCode; }
  set uniqueCode(val) { this._uniqueCode = val ? val.toUpperCase().trim() : ''; }

  get totalTips() { return this._totalTips; }
  set totalTips(val) { this._totalTips = Number(val || 0); }

  get tipCount() { return this._tipCount; }
  set tipCount(val) { this._tipCount = Number(val || 0); }

  get isVerified() { return this._isVerified; }
  set isVerified(val) { this._isVerified = !!val; }

  get verificationToken() { return this._verificationToken; }
  set verificationToken(val) { this._verificationToken = val; }

  get tokenExpiry() { return this._tokenExpiry; }
  set tokenExpiry(val) { this._tokenExpiry = val; }

  get liveStatus() { return this._liveStatus; }
  set liveStatus(val) { this._liveStatus = val; }

  get activeEvent() { return this._activeEvent; }
  set activeEvent(val) { this._activeEvent = val; }

  async save() {
    const p = getPool();
    if (this._isNew) {
      if (!this.id) {
        this.id = crypto.randomUUID();
        this._id = this.id;
      }
      
      const sql = `
        INSERT INTO artist (
          id, name, contact, artist_code, email, password, is_verified, verification_token, token_expiry, total_tips, tip_count, live_status, active_event
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
        ) RETURNING *;
      `;
      const name = this.artistName || 'Unnamed Artist';
      const artist_code = this.uniqueCode || `REF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      const params = [
        this.id,
        name,
        this.email,
        artist_code,
        this.email,
        this.password,
        this.isVerified,
        this.verificationToken || null,
        this.tokenExpiry || null,
        this.totalTips,
        this.tipCount,
        this.liveStatus || 'Offline',
        this.activeEvent || null
      ];
      const res = await p.query(sql, params);
      this._isNew = false;
      return new ArtistDocument(res.rows[0]);
    } else {
      const sql = `
        UPDATE artist SET
          name = $2,
          contact = $3,
          artist_code = $4,
          email = $5,
          password = $6,
          is_verified = $7,
          verification_token = $8,
          token_expiry = $9,
          total_tips = $10,
          tip_count = $11,
          live_status = $12,
          active_event = $13,
          updated_at = NOW()
        WHERE id = $1
        RETURNING *;
      `;
      const name = this.artistName || 'Unnamed Artist';
      const artist_code = this.uniqueCode || `REF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      const params = [
        this.id,
        name,
        this.email,
        artist_code,
        this.email,
        this.password,
        this.isVerified,
        this.verificationToken || null,
        this.tokenExpiry || null,
        this.totalTips,
        this.tipCount,
        this.liveStatus || 'Offline',
        this.activeEvent || null
      ];
      const res = await p.query(sql, params);
      return new ArtistDocument(res.rows[0]);
    }
  }
}

async function findOnePostgres(query) {
  const p = getPool();
  let sql = 'SELECT * FROM artist WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (query.email) {
    sql += ` AND (email = $${paramIndex} OR contact = $${paramIndex})`;
    params.push(query.email);
    paramIndex++;
  }
  if (query.uniqueCode) {
    sql += ` AND artist_code = $${paramIndex}`;
    params.push(query.uniqueCode);
    paramIndex++;
  }
  if (query.verificationToken) {
    sql += ` AND verification_token = $${paramIndex}`;
    params.push(query.verificationToken);
    paramIndex++;
  }
  if (query.tokenExpiry && query.tokenExpiry.$gt) {
    sql += ` AND token_expiry > $${paramIndex}`;
    params.push(query.tokenExpiry.$gt);
    paramIndex++;
  }

  const res = await p.query(sql, params);
  if (res.rows.length === 0) {
    return null;
  }
  return new ArtistDocument(res.rows[0]);
}

function findPostgres(query) {
  const promiseChain = {
    select: async function(fields) {
      const docs = await executeFind();
      const fieldList = fields.split(/\s+/);
      return docs.map(doc => {
        const selected = {};
        fieldList.forEach(f => {
          selected[f] = doc[f];
        });
        return selected;
      });
    },
    then: function(onSuccess, onFailure) {
      return executeFind().then(onSuccess, onFailure);
    }
  };

  async function executeFind() {
    const p = getPool();
    let sql = 'SELECT * FROM artist WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (query) {
      if (query.artistName) {
        if (query.artistName.$exists && query.artistName.$ne === "") {
          sql += " AND name IS NOT NULL AND name <> ''";
        }
      }
      if (query.uniqueCode) {
        if (query.uniqueCode.$exists && query.uniqueCode.$ne === "") {
          sql += " AND artist_code IS NOT NULL AND artist_code <> ''";
        }
      }
      if (query.liveStatus) {
        sql += ` AND live_status = $${paramIndex}`;
        params.push(query.liveStatus);
        paramIndex++;
      }
    }

    const res = await p.query(sql, params);
    return res.rows.map(row => new ArtistDocument(row));
  }

  return promiseChain;
}

async function findOneAndUpdatePostgres(filter, update, options = {}) {
  const artist = await findOnePostgres(filter);
  if (!artist) {
    return null;
  }
  
  if (update.liveStatus !== undefined) artist.liveStatus = update.liveStatus;
  if (update.activeEvent !== undefined) artist.activeEvent = update.activeEvent;
  if (update.email !== undefined) artist.email = update.email;
  if (update.artistName !== undefined) artist.artistName = update.artistName;
  if (update.password !== undefined) artist.password = update.password;
  if (update.uniqueCode !== undefined) artist.uniqueCode = update.uniqueCode;
  if (update.totalTips !== undefined) artist.totalTips = update.totalTips;
  if (update.tipCount !== undefined) artist.tipCount = update.tipCount;
  if (update.isVerified !== undefined) artist.isVerified = update.isVerified;
  if (update.verificationToken !== undefined) artist.verificationToken = update.verificationToken;
  if (update.tokenExpiry !== undefined) artist.tokenExpiry = update.tokenExpiry;

  return await artist.save();
}


// --- UNIFIED DATABASE EXPORTS ---
export async function connectToDatabase() {
  if (isPostgres()) {
    return connectToDatabasePostgres();
  } else {
    return connectToDatabaseMongo();
  }
}

const ArtistProxy = function(data) {
  if (isPostgres()) {
    return new ArtistDocument(data);
  } else {
    return new ArtistMongo(data);
  }
};

ArtistProxy.findOne = async (query) => {
  if (isPostgres()) {
    return findOnePostgres(query);
  } else {
    return ArtistMongo.findOne(query);
  }
};

ArtistProxy.find = (query) => {
  if (isPostgres()) {
    return findPostgres(query);
  } else {
    return ArtistMongo.find(query);
  }
};

ArtistProxy.findOneAndUpdate = async (filter, update, options) => {
  if (isPostgres()) {
    return findOneAndUpdatePostgres(filter, update, options);
  } else {
    return ArtistMongo.findOneAndUpdate(filter, update, options);
  }
};

export { ArtistProxy as Artist };
