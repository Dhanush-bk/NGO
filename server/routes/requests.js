import express from 'express';
import {
  applyToRequest,
  createNotification,
  createRequest,
  countVolunteerPostsWithin,
  findNearbyVolunteersForRequest,
  findRequestById,
  findUserApplicationStatus,
  listNearbyNgoRequests,
  listOwnedRequests,
  setApplicantStatus,
} from '../store.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function requireCoordinates(body) {
  const latitude = body.latitude;
  const longitude = body.longitude;

  if (!Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude))) {
    return null;
  }

  return {
    latitude: Number(latitude),
    longitude: Number(longitude),
  };
}

router.get('/owned', requireAuth, async (req, res, next) => {
  try {
    const requests = await listOwnedRequests(req.user.id);
    return res.json({ requests });
  } catch (error) {
    next(error);
  }
});

router.get('/nearby', requireAuth, requireRole('volunteer'), async (req, res, next) => {
  try {
    const coordinates = {
      latitude: Number(req.query.latitude || req.user.latitude),
      longitude: Number(req.query.longitude || req.user.longitude),
    };

    if (!Number.isFinite(coordinates.latitude) || !Number.isFinite(coordinates.longitude)) {
      return res.status(400).json({
        message: 'Location coordinates are required to view nearby requests.',
      });
    }

    const requests = await listNearbyNgoRequests({
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      radiusKm: Number(req.query.radiusKm || 5),
      category: String(req.query.category || ''),
      skills: normalizeList(req.query.skills || ''),
    });

    const decorated = await Promise.all(
      requests.map(async (request) => ({
        ...request,
        myApplicationStatus: await findUserApplicationStatus(request.id, req.user.id),
      }))
    );

    return res.json({ requests: decorated });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const kind = String(req.body.kind || '').toLowerCase().trim();
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const category = String(req.body.category || '').trim();
    const volunteersNeeded = Number(req.body.volunteersNeeded || 1);
    const locationLabel = String(req.body.locationLabel || '').trim();
    const requiredSkills = normalizeList(req.body.requiredSkills);
    const coordinates = requireCoordinates(req.body);

    if (!['ngo', 'volunteer'].includes(kind)) {
      return res.status(400).json({ message: 'Request kind is required.' });
    }

    if (req.user.role === 'ngo' && kind !== 'ngo') {
      return res.status(403).json({
        message: 'NGO accounts can only create NGO requests.',
      });
    }

    if (req.user.role === 'volunteer' && kind !== 'volunteer') {
      return res.status(403).json({
        message: 'Volunteer accounts can only create volunteer posts.',
      });
    }

    if (!title || !description || !category || !locationLabel) {
      return res.status(400).json({
        message: 'Title, description, category, and location are required.',
      });
    }

    if (kind === 'ngo' && !coordinates) {
      return res.status(400).json({
        message: 'Please capture GPS coordinates before posting an NGO request.',
      });
    }

    if (kind === 'volunteer') {
      const postsThisWeek = await countVolunteerPostsWithin(
        req.user.id,
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      );
      if (postsThisWeek >= 2) {
        return res.status(429).json({
          message: 'Volunteer posts are limited to 2 per 7 days.',
        });
      }
    }

    const request = await createRequest({
      creatorId: req.user.id,
      creatorName: req.user.name,
      creatorEmail: req.user.email,
      creatorRole: req.user.role,
      kind,
      title,
      description,
      category,
      volunteersNeeded: Number.isFinite(volunteersNeeded) ? volunteersNeeded : 1,
      locationLabel,
      requiredSkills,
      latitude: coordinates ? coordinates.latitude : req.body.latitude ?? null,
      longitude: coordinates ? coordinates.longitude : req.body.longitude ?? null,
      status: 'open',
    });

    if (kind === 'ngo') {
      const nearbyVolunteers = await findNearbyVolunteersForRequest(request);
      await Promise.all(
        nearbyVolunteers.map((volunteer) =>
          createNotification({
            recipientId: volunteer.id,
            type: 'request_posted',
            title: `New request near you: ${request.title}`,
            message: `${request.creatorName} posted a ${request.category.toLowerCase()} request within 5 km.`,
            requestId: request.id,
            relatedUserId: req.user.id,
          })
        )
      );
    }

    return res.status(201).json({ request });
  } catch (error) {
    next(error);
  }
});

router.post('/:requestId/apply', requireAuth, requireRole('volunteer'), async (req, res, next) => {
  try {
    const request = await findRequestById(req.params.requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    const updatedRequest = await applyToRequest(req.params.requestId, req.user);

    await createNotification({
      recipientId: request.creatorId,
      type: 'application_submitted',
      title: `${req.user.name} applied to ${request.title}`,
      message: `${req.user.name} has applied for "${request.title}".`,
      requestId: request.id,
      relatedUserId: req.user.id,
    });

    return res.json({
      request: updatedRequest,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:requestId/applicants', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const request = await findRequestById(req.params.requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    if (request.creatorId !== req.user.id) {
      return res.status(403).json({ message: 'You can only view applicants for your own requests.' });
    }

    return res.json({
      applicants: request.applicants,
      request,
    });
  } catch (error) {
    next(error);
  }
});

router.patch(
  '/:requestId/applicants/:applicantId',
  requireAuth,
  requireRole('ngo'),
  async (req, res, next) => {
    try {
      const request = await findRequestById(req.params.requestId);
      if (!request) {
        return res.status(404).json({ message: 'Request not found.' });
      }

      if (request.creatorId !== req.user.id) {
        return res.status(403).json({ message: 'You can only manage applicants on your own requests.' });
      }

      const status = String(req.body.status || '').toLowerCase().trim();
      if (!['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Status must be accepted or rejected.' });
      }

      const updatedRequest = await setApplicantStatus({
        requestId: request.id,
        applicantUserId: req.params.applicantId,
        status,
      });

      const applicant = updatedRequest.applicants.find(
        (item) => item.userId === req.params.applicantId
      );

      await createNotification({
        recipientId: req.params.applicantId,
        type: 'application_decision',
        title:
          status === 'accepted'
            ? `Accepted for ${updatedRequest.title}`
            : `Not selected for ${updatedRequest.title}`,
        message:
          status === 'accepted'
            ? `Your application for "${updatedRequest.title}" was accepted.`
            : `Your application for "${updatedRequest.title}" was rejected.`,
        requestId: updatedRequest.id,
        relatedUserId: req.user.id,
      });

      return res.json({
        request: updatedRequest,
        applicant,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
