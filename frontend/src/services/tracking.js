import api from './api';

const VISITOR_KEY = 'mp_visitor_id';
const SESSION_KEY = 'mp_session';
const COMPANY_KEY = 'mp_visitor_company';
const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

const uuid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export function getVisitorId() {
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = `v-${uuid()}`;
    localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

/** Returns the active session. A gap over 30 minutes starts a new session (repeat visit). */
export function getSession() {
  const now = Date.now();
  let session = null;
  try {
    session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    session = null;
  }
  if (!session || now - (session.lastActive || 0) > SESSION_TTL) {
    const returning = Boolean(session);
    session = { id: `s-${uuid()}`, startedAt: now, lastActive: now, returning };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    session.lastActive = now;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  return session;
}

export function consumeReturning() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (session?.returning) {
      session.returning = false;
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    /* ignore malformed session */
  }
}

export function getVisitorCompany() {
  try {
    return JSON.parse(localStorage.getItem(COMPANY_KEY) || 'null');
  } catch {
    return null;
  }
}

export function setVisitorCompany(company) {
  if (!company) localStorage.removeItem(COMPANY_KEY);
  else localStorage.setItem(COMPANY_KEY, JSON.stringify(company));
}

export async function track(eventType, page, metadata = {}) {
  try {
    const company = getVisitorCompany();
    const session = getSession();
    await api.post('/tracking/events', {
      visitorId: getVisitorId(),
      sessionId: session.id,
      companyId: company?._id || company?.id || null,
      eventType,
      page,
      metadata: { ...metadata, returningVisitor: session.returning, companyName: company?.name || undefined },
    });
  } catch {
    // Tracking must never break the public site.
  }
}

export async function sendEnquiry(payload) {
  const company = getVisitorCompany();
  const session = getSession();
  const { data } = await api.post('/tracking/contact-enquiry', {
    visitorId: getVisitorId(),
    sessionId: session.id,
    companyId: company?._id || company?.id || null,
    ...payload,
  });
  return data;
}
