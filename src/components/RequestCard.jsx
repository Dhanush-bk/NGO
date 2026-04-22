import { formatDateTime, formatDistance } from '../lib/format.js';

function StatusPill({ status }) {
  const tone =
    status === 'open'
      ? 'bg-emerald-100 text-emerald-700'
      : status === 'filled'
      ? 'bg-orange-100 text-orange-700'
      : 'bg-slate-100 text-slate-600';

  return <span className={`badge ${tone}`}>{status}</span>;
}

export default function RequestCard({
  request,
  role,
  currentUserId,
  expanded,
  onToggleApplicants,
  onApply,
  onDecision,
}) {
  const isOwnRequest = request.creatorId === currentUserId;
  const acceptedCount = request.applicants.filter((applicant) => applicant.status === 'accepted').length;
  const pendingCount = request.applicants.filter((applicant) => applicant.status === 'pending').length;

  return (
    <article className="panel p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge bg-emerald-100 text-emerald-700">
              {request.kind === 'ngo' ? 'NGO request' : 'Volunteer post'}
            </span>
            <StatusPill status={request.status} />
            {isOwnRequest ? <span className="badge bg-slate-100 text-slate-600">Your post</span> : null}
            {request.distanceKm !== undefined && request.distanceKm !== null ? (
              <span className="badge bg-sky-100 text-sky-700">
                {formatDistance(request.distanceKm)}
              </span>
            ) : null}
            {request.myApplicationStatus ? (
              <span className="badge bg-orange-100 text-orange-700">
                {request.myApplicationStatus}
              </span>
            ) : null}
          </div>

          <div>
            <h3 className="display-font text-2xl text-slate-900">{request.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{request.description}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="badge bg-slate-100 text-slate-600">{request.category}</span>
            <span className="badge bg-slate-100 text-slate-600">
              {request.locationLabel || 'Location not set'}
            </span>
            <span className="badge bg-slate-100 text-slate-600">
              {request.volunteersNeeded} volunteer{request.volunteersNeeded === 1 ? '' : 's'} needed
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:min-w-[220px]">
          <div className="rounded-3xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Posted by
            </p>
            <p className="mt-1 font-semibold text-slate-900">{request.creatorName}</p>
            <p className="mt-1 text-sm text-slate-500">{formatDateTime(request.createdAt)}</p>
          </div>

          {role === 'volunteer' && request.kind === 'ngo' ? (
            <button
              className="button-primary"
              type="button"
              onClick={() => onApply(request.id)}
              disabled={
                request.status !== 'open' ||
                request.myApplicationStatus === 'pending' ||
                request.myApplicationStatus === 'accepted'
              }
            >
              {request.myApplicationStatus === 'pending'
                ? 'Application pending'
                : request.myApplicationStatus === 'accepted'
                ? 'Accepted'
                : request.myApplicationStatus === 'rejected'
                ? 'Rejected'
                : 'Apply now'}
            </button>
          ) : null}

          {role === 'ngo' && isOwnRequest && request.kind === 'ngo' ? (
            <button className="button-secondary" type="button" onClick={onToggleApplicants}>
              {expanded ? 'Hide applicants' : `View applicants (${request.applicants.length})`}
            </button>
          ) : null}
        </div>
      </div>

      {request.requiredSkills.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {request.requiredSkills.map((skill) => (
            <span key={skill} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {skill}
            </span>
          ))}
        </div>
      ) : null}

      {role === 'ngo' && isOwnRequest && request.kind === 'ngo' && expanded ? (
        <div className="mt-5 rounded-[24px] bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Applicants</p>
              <p className="text-xs text-slate-500">
                {acceptedCount}/{request.volunteersNeeded} accepted, {pendingCount} pending
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {request.applicants.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                No volunteers have applied yet.
              </p>
            ) : (
              request.applicants.map((applicant) => (
                <div
                  key={applicant.userId}
                  className="rounded-3xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{applicant.userName}</p>
                      <p className="mt-1 text-sm text-slate-500">{applicant.userEmail}</p>
                      {applicant.userPhone ? (
                        <p className="text-sm text-slate-500">{applicant.userPhone}</p>
                      ) : null}
                      {applicant.skills.length ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {applicant.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-col gap-2 lg:items-end">
                      <span
                        className={`badge ${
                          applicant.status === 'accepted'
                            ? 'bg-emerald-100 text-emerald-700'
                            : applicant.status === 'rejected'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {applicant.status}
                      </span>
                      {applicant.status === 'pending' ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="button-primary px-3 py-2 text-xs"
                            type="button"
                            onClick={() => onDecision(request.id, applicant.userId, 'accepted')}
                            disabled={request.status === 'filled'}
                            title={request.status === 'filled' ? 'This request is already full.' : ''}
                          >
                            Accept
                          </button>
                          <button
                            className="button-secondary px-3 py-2 text-xs"
                            type="button"
                            onClick={() => onDecision(request.id, applicant.userId, 'rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </article>
  );
}
