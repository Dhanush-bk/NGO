import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  createUser,
  findUserByEmail,
  updateUserLocation,
} from '../store.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function normalizeRole(value) {
  return String(value || '').toLowerCase().trim();
}

function normalizeSkills(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET || 'gohelp-dev-secret',
    { expiresIn: '7d' }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    locationLabel: user.locationLabel,
    latitude: user.latitude,
    longitude: user.longitude,
    skills: user.skills,
  };
}

router.post('/signup', async (req, res, next) => {
  try {
    const role = normalizeRole(req.body.role);
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');
    const locationLabel = String(req.body.locationLabel || '').trim();
    const latitude = req.body.latitude;
    const longitude = req.body.longitude;
    const skills = normalizeSkills(req.body.skills);

    if (!['ngo', 'volunteer'].includes(role)) {
      return res.status(400).json({ message: 'Please choose NGO or Volunteer.' });
    }

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Name, email, phone, and password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      name,
      email,
      phone,
      role,
      locationLabel,
      latitude,
      longitude,
      skills: role === 'volunteer' ? skills : [],
      passwordHash,
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const role = normalizeRole(req.body.role);
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!['ngo', 'volunteer'].includes(role)) {
      return res.status(400).json({ message: 'Please choose NGO or Volunteer.' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.role !== role) {
      return res.status(403).json({
        message: `This account is registered as a ${user.role.toUpperCase()} profile.`,
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({
    user: publicUser(req.user),
  });
});

router.patch('/me/location', requireAuth, async (req, res, next) => {
  try {
    const latitude = req.body.latitude;
    const longitude = req.body.longitude;
    const locationLabel = String(req.body.locationLabel || '').trim();
    const updated = await updateUserLocation(req.user.id, {
      latitude,
      longitude,
      locationLabel,
    });

    return res.json({
      user: publicUser(updated),
    });
  } catch (error) {
    next(error);
  }
});

export default router;

