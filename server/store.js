import mongoose from 'mongoose';
import { randomUUID } from 'crypto';
import { calculateDistanceKm } from '../shared/geo.js';

const memory = {
  users: [],
  requests: [],
  notifications: [],
};

let mode = 'memory';
let UserModel;
let RequestModel;
let NotificationModel;

const applicantSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    userPhone: { type: String, default: '' },
    skills: [{ type: String, default: [] }],
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    appliedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['ngo', 'volunteer'],
      required: true,
    },
    locationLabel: { type: String, default: '' },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    skills: [{ type: String, default: [] }],
  },
  { timestamps: true, versionKey: false }
);

const requestSchema = new mongoose.Schema(
  {
    creatorId: { type: String, required: true, index: true },
    creatorName: { type: String, required: true },
    creatorEmail: { type: String, required: true },
    creatorRole: { type: String, enum: ['ngo', 'volunteer'], required: true },
    kind: { type: String, enum: ['ngo', 'volunteer'], required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    requiredSkills: [{ type: String, default: [] }],
    volunteersNeeded: { type: Number, default: 1 },
    locationLabel: { type: String, default: '' },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    status: {
      type: String,
      enum: ['open', 'filled', 'closed'],
      default: 'open',
    },
    applicants: [applicantSchema],
  },
  { timestamps: true, versionKey: false }
);

const notificationSchema = new mongoose.Schema(
  {
    recipientId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: [
        'request_posted',
        'application_submitted',
        'application_decision',
        'system',
      ],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    requestId: { type: String, default: null },
    relatedUserId: { type: String, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false }
);

function toStringId(value) {
  if (value == null) return null;
  return typeof value === 'string' ? value : String(value);
}

function asPlain(doc) {
  if (!doc) return null;
  const raw =
    typeof doc.toObject === 'function'
      ? doc.toObject({ versionKey: false })
      : structuredClone(doc);
  return raw;
}

function convertUser(doc) {
  const raw = asPlain(doc);
  if (!raw) return null;
  return {
    id: toStringId(raw.id || raw._id),
    name: raw.name,
    email: raw.email,
    phone: raw.phone || '',
    role: raw.role,
    locationLabel: raw.locationLabel || '',
    latitude:
      raw.latitude === undefined || raw.latitude === null
        ? null
        : Number(raw.latitude),
    longitude:
      raw.longitude === undefined || raw.longitude === null
        ? null
        : Number(raw.longitude),
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function convertRequest(doc) {
  const raw = asPlain(doc);
  if (!raw) return null;
  return {
    id: toStringId(raw.id || raw._id),
    creatorId: toStringId(raw.creatorId),
    creatorName: raw.creatorName,
    creatorEmail: raw.creatorEmail,
    creatorRole: raw.creatorRole,
    kind: raw.kind,
    title: raw.title,
    description: raw.description,
    category: raw.category,
    requiredSkills: Array.isArray(raw.requiredSkills) ? raw.requiredSkills : [],
    volunteersNeeded: Number(raw.volunteersNeeded || 1),
    locationLabel: raw.locationLabel || '',
    latitude:
      raw.latitude === undefined || raw.latitude === null
        ? null
        : Number(raw.latitude),
    longitude:
      raw.longitude === undefined || raw.longitude === null
        ? null
        : Number(raw.longitude),
    status: raw.status || 'open',
    applicants: Array.isArray(raw.applicants)
      ? raw.applicants.map((applicant) => ({
          userId: toStringId(applicant.userId),
          userName: applicant.userName,
          userEmail: applicant.userEmail,
          userPhone: applicant.userPhone || '',
          skills: Array.isArray(applicant.skills) ? applicant.skills : [],
          status: applicant.status || 'pending',
          appliedAt: applicant.appliedAt,
        }))
      : [],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function convertNotification(doc) {
  const raw = asPlain(doc);
  if (!raw) return null;
  return {
    id: toStringId(raw.id || raw._id),
    recipientId: toStringId(raw.recipientId),
    type: raw.type || 'system',
    title: raw.title,
    message: raw.message,
    requestId: raw.requestId ? toStringId(raw.requestId) : null,
    relatedUserId: raw.relatedUserId ? toStringId(raw.relatedUserId) : null,
    read: Boolean(raw.read),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function toObjectIdString(value) {
  return value == null ? null : toStringId(value);
}

function currentISO() {
  return new Date().toISOString();
}

function oneWeekAgo() {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
}

function countAccepted(applicants = []) {
  return applicants.filter((item) => item.status === 'accepted').length;
}

function matchesSkills(requestSkills = [], selectedSkills = []) {
  if (!selectedSkills.length) return true;
  const normalizedRequestSkills = requestSkills.map((item) =>
    item.toLowerCase().trim()
  );
  return selectedSkills.some((skill) =>
    normalizedRequestSkills.includes(skill.toLowerCase().trim())
  );
}

async function initMongoModels() {
  UserModel =
    mongoose.models.User ||
    mongoose.model('User', userSchema, 'users');
  RequestModel =
    mongoose.models.Request ||
    mongoose.model('Request', requestSchema, 'requests');
  NotificationModel =
    mongoose.models.Notification ||
    mongoose.model('Notification', notificationSchema, 'notifications');
}

export async function initStore() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    mode = 'memory';
    return { mode };
  }

  try {
    await mongoose.connect(mongoUri, {
      dbName: process.env.MONGO_DB || 'gohelp',
    });
    await initMongoModels();
    mode = 'mongo';
    return { mode };
  } catch (error) {
    mode = 'memory';
    console.warn(
      '[GO.help] MongoDB unavailable, using in-memory store for this session.'
    );
    console.warn(error.message);
    return { mode };
  }
}

export function getStoreMode() {
  return mode;
}

export async function createUser(data) {
  const record = {
    name: data.name,
    email: data.email,
    phone: data.phone || '',
    passwordHash: data.passwordHash,
    role: data.role,
    locationLabel: data.locationLabel || '',
    latitude:
      data.latitude === undefined || data.latitude === null
        ? null
        : Number(data.latitude),
    longitude:
      data.longitude === undefined || data.longitude === null
        ? null
        : Number(data.longitude),
    skills: Array.isArray(data.skills) ? data.skills : [],
  };

  if (mode === 'mongo') {
    const created = await UserModel.create(record);
    return convertUser(created);
  }

  const created = {
    id: randomUUID(),
    ...record,
    createdAt: currentISO(),
    updatedAt: currentISO(),
  };
  memory.users.push(created);
  return convertUser(created);
}

export async function findUserByEmail(email) {
  if (mode === 'mongo') {
    const user = await UserModel.findOne({ email: email.toLowerCase() });
    return user ? { ...convertUser(user), passwordHash: user.passwordHash } : null;
  }

  const user = memory.users.find(
    (item) => item.email.toLowerCase() === email.toLowerCase()
  );
  return user ? { ...convertUser(user), passwordHash: user.passwordHash } : null;
}

export async function findUserById(userId) {
  if (!userId) return null;

  if (mode === 'mongo') {
    const user = await UserModel.findById(userId);
    return user ? { ...convertUser(user), passwordHash: user.passwordHash } : null;
  }

  const user = memory.users.find((item) => item.id === toObjectIdString(userId));
  return user ? { ...convertUser(user), passwordHash: user.passwordHash } : null;
}

export async function listVolunteers() {
  if (mode === 'mongo') {
    const users = await UserModel.find({ role: 'volunteer' });
    return users.map(convertUser);
  }

  return memory.users
    .filter((item) => item.role === 'volunteer')
    .map((item) => convertUser(item));
}

export async function updateUserLocation(userId, data) {
  const payload = {
    locationLabel: data.locationLabel || '',
    latitude:
      data.latitude === undefined || data.latitude === null
        ? null
        : Number(data.latitude),
    longitude:
      data.longitude === undefined || data.longitude === null
        ? null
        : Number(data.longitude),
  };

  if (mode === 'mongo') {
    const updated = await UserModel.findByIdAndUpdate(userId, payload, {
      new: true,
    });
    return convertUser(updated);
  }

  const user = memory.users.find((item) => item.id === toObjectIdString(userId));
  if (!user) return null;
  Object.assign(user, payload, { updatedAt: currentISO() });
  return convertUser(user);
}

export async function createRequest(data) {
  const record = {
    creatorId: data.creatorId,
    creatorName: data.creatorName,
    creatorEmail: data.creatorEmail,
    creatorRole: data.creatorRole,
    kind: data.kind,
    title: data.title,
    description: data.description,
    category: data.category,
    requiredSkills: Array.isArray(data.requiredSkills) ? data.requiredSkills : [],
    volunteersNeeded: Number(data.volunteersNeeded || 1),
    locationLabel: data.locationLabel || '',
    latitude:
      data.latitude === undefined || data.latitude === null
        ? null
        : Number(data.latitude),
    longitude:
      data.longitude === undefined || data.longitude === null
        ? null
        : Number(data.longitude),
    status: data.status || 'open',
    applicants: [],
  };

  if (mode === 'mongo') {
    const created = await RequestModel.create(record);
    return convertRequest(created);
  }

  const created = {
    id: randomUUID(),
    ...record,
    createdAt: currentISO(),
    updatedAt: currentISO(),
  };
  memory.requests.push(created);
  return convertRequest(created);
}

export async function listOwnedRequests(userId) {
  const ownerId = toObjectIdString(userId);
  if (mode === 'mongo') {
    const requests = await RequestModel.find({ creatorId: ownerId }).sort({
      createdAt: -1,
    });
    return requests.map(convertRequest);
  }

  return memory.requests
    .filter((item) => item.creatorId === ownerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((item) => convertRequest(item));
}

export async function findRequestById(requestId) {
  if (mode === 'mongo') {
    const request = await RequestModel.findById(requestId);
    return convertRequest(request);
  }

  const request = memory.requests.find((item) => item.id === toObjectIdString(requestId));
  return convertRequest(request);
}

export async function listNearbyNgoRequests({
  latitude,
  longitude,
  radiusKm = 5,
  category = '',
  skills = [],
}) {
  const userPoint = {
    latitude: Number(latitude),
    longitude: Number(longitude),
  };

  const allRequests =
    mode === 'mongo'
      ? await RequestModel.find({ kind: 'ngo', status: 'open' })
      : memory.requests.filter((item) => item.kind === 'ngo' && item.status === 'open');

  const normalizedCategory = category.toLowerCase().trim();
  const selectedSkills = Array.isArray(skills)
    ? skills.filter(Boolean)
    : String(skills || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

  return allRequests
    .map((item) => convertRequest(item))
    .map((request) => ({
      ...request,
      distanceKm: calculateDistanceKm(userPoint, {
        latitude: request.latitude,
        longitude: request.longitude,
      }),
    }))
    .filter((request) => Number.isFinite(request.distanceKm))
    .filter((request) => request.distanceKm <= Number(radiusKm || 5))
    .filter((request) =>
      normalizedCategory ? request.category.toLowerCase() === normalizedCategory : true
    )
    .filter((request) => matchesSkills(request.requiredSkills, selectedSkills))
    .sort((a, b) => a.distanceKm - b.distanceKm || new Date(b.createdAt) - new Date(a.createdAt));
}

export async function countVolunteerPostsWithin(userId, sinceDate) {
  const creatorId = toObjectIdString(userId);
  if (mode === 'mongo') {
    return RequestModel.countDocuments({
      creatorId,
      kind: 'volunteer',
      createdAt: { $gte: sinceDate },
    });
  }

  return memory.requests.filter(
    (item) =>
      item.creatorId === creatorId &&
      item.kind === 'volunteer' &&
      new Date(item.createdAt) >= sinceDate
  ).length;
}

export async function applyToRequest(requestId, volunteer) {
  const request = mode === 'mongo'
    ? await RequestModel.findById(requestId)
    : memory.requests.find((item) => item.id === toObjectIdString(requestId));

  if (!request) {
    throw new Error('Request not found');
  }

  if (request.kind !== 'ngo') {
    throw new Error('Only NGO requests accept volunteer applications');
  }

  if (toObjectIdString(request.creatorId) === toObjectIdString(volunteer.id)) {
    throw new Error('You cannot apply to your own request');
  }

  const applicants = request.applicants || [];
  const existingApplicant = applicants.find(
    (item) => toObjectIdString(item.userId) === toObjectIdString(volunteer.id)
  );
  if (existingApplicant) {
    throw new Error('You already applied to this request');
  }

  const applicant = {
    userId: toObjectIdString(volunteer.id),
    userName: volunteer.name,
    userEmail: volunteer.email,
    userPhone: volunteer.phone || '',
    skills: Array.isArray(volunteer.skills) ? volunteer.skills : [],
    status: 'pending',
    appliedAt: currentISO(),
  };

  if (mode === 'mongo') {
    request.applicants.push(applicant);
    request.updatedAt = new Date();
    await request.save();
    return convertRequest(request);
  }

  request.applicants = [...applicants, applicant];
  request.updatedAt = currentISO();
  return convertRequest(request);
}

export async function setApplicantStatus({
  requestId,
  applicantUserId,
  status,
}) {
  const nextStatus = status;
  const request =
    mode === 'mongo'
      ? await RequestModel.findById(requestId)
      : memory.requests.find((item) => item.id === toObjectIdString(requestId));

  if (!request) {
    throw new Error('Request not found');
  }

  const applicants = request.applicants || [];
  const applicant = applicants.find(
    (item) => toObjectIdString(item.userId) === toObjectIdString(applicantUserId)
  );

  if (!applicant) {
    throw new Error('Applicant not found');
  }

  if (nextStatus === 'accepted') {
    const acceptedCount = countAccepted(applicants);
    if (acceptedCount >= Number(request.volunteersNeeded || 1) && applicant.status !== 'accepted') {
      throw new Error('This request already reached its volunteer limit');
    }
  }

  applicant.status = nextStatus;

  const acceptedCount = countAccepted(applicants);
  request.status = acceptedCount >= Number(request.volunteersNeeded || 1) ? 'filled' : 'open';
  request.updatedAt = mode === 'mongo' ? new Date() : currentISO();

  if (mode === 'mongo') {
    await request.save();
  }

  return convertRequest(request);
}

export async function listNotifications(userId) {
  const recipientId = toObjectIdString(userId);
  if (mode === 'mongo') {
    const items = await NotificationModel.find({ recipientId }).sort({
      createdAt: -1,
    });
    return items.map(convertNotification);
  }

  return memory.notifications
    .filter((item) => item.recipientId === recipientId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((item) => convertNotification(item));
}

export async function createNotification(data) {
  const record = {
    recipientId: data.recipientId,
    type: data.type || 'system',
    title: data.title,
    message: data.message,
    requestId: data.requestId || null,
    relatedUserId: data.relatedUserId || null,
    read: false,
  };

  if (mode === 'mongo') {
    const created = await NotificationModel.create(record);
    return convertNotification(created);
  }

  const created = {
    id: randomUUID(),
    ...record,
    createdAt: currentISO(),
    updatedAt: currentISO(),
  };
  memory.notifications.push(created);
  return convertNotification(created);
}

export async function markNotificationRead(notificationId, userId) {
  const id = toObjectIdString(notificationId);
  const ownerId = toObjectIdString(userId);

  if (mode === 'mongo') {
    const notification = await NotificationModel.findOneAndUpdate(
      { _id: id, recipientId: ownerId },
      { read: true },
      { new: true }
    );
    return convertNotification(notification);
  }

  const notification = memory.notifications.find(
    (item) => item.id === id && item.recipientId === ownerId
  );
  if (!notification) return null;
  notification.read = true;
  notification.updatedAt = currentISO();
  return convertNotification(notification);
}

export async function listUsersForRadiusSearch() {
  if (mode === 'mongo') {
    const users = await UserModel.find({ role: 'volunteer' });
    return users.map(convertUser);
  }

  return memory.users
    .filter((item) => item.role === 'volunteer')
    .map((item) => convertUser(item));
}

export async function findNearbyVolunteersForRequest(request) {
  const volunteers = await listUsersForRadiusSearch();
  if (!Number.isFinite(request.latitude) || !Number.isFinite(request.longitude)) {
    return [];
  }

  return volunteers.filter((volunteer) => {
    if (!Number.isFinite(volunteer.latitude) || !Number.isFinite(volunteer.longitude)) {
      return false;
    }

    return (
      calculateDistanceKm(
        {
          latitude: volunteer.latitude,
          longitude: volunteer.longitude,
        },
        {
          latitude: request.latitude,
          longitude: request.longitude,
        }
      ) <= 5
    );
  });
}

export async function countRequestApplications(requestId) {
  const request = await findRequestById(requestId);
  if (!request) return 0;
  return request.applicants.length;
}

export async function findUserApplicationStatus(requestId, userId) {
  const request = await findRequestById(requestId);
  if (!request) return null;
  const applicant = request.applicants.find(
    (item) => item.userId === toObjectIdString(userId)
  );
  return applicant ? applicant.status : null;
}
