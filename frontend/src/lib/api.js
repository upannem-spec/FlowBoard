/**
 * Single HTTP layer for the whole app.
 * - adds the Bearer token
 * - refreshes the session once on 401 and replays the request
 * - turns API error bodies into ApiClientError instances
 */

const RAW_BASE = import.meta.env.VITE_API_URL;
const BASE_URL = (RAW_BASE || 'http://localhost:5000/api').replace(/\/+$/, '');

// A production build without VITE_API_URL would silently call localhost and
// every request would fail. Say so loudly instead.
if (import.meta.env.PROD && !RAW_BASE) {
  console.error(
    '[api] VITE_API_URL was not set for this build. Requests go to ' +
      BASE_URL +
      ' and will fail. Set it in the Vercel project settings and redeploy.'
  );
}

const REQUEST_TIMEOUT_MS = 25000;

// The session layer registers here so an expired refresh can sign the user out.
let sessionExpiredHandler = null;
export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler;
}

const ACCESS_KEY = 'flowboard.access_token';
const REFRESH_KEY = 'flowboard.refresh_token';

export class ApiClientError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const getAccessToken = () => localStorage.getItem(ACCESS_KEY);
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);

export function setSession(session) {
  if (!session?.accessToken) {
    clearSession();
    return;
  }
  localStorage.setItem(ACCESS_KEY, session.accessToken);
  if (session.refreshToken) localStorage.setItem(REFRESH_KEY, session.refreshToken);
}

export function clearSession() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

async function parse(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function toError(response, payload) {
  const error = payload?.error || {};
  return new ApiClientError(
    response.status,
    error.code || 'HTTP_ERROR',
    error.message || `Request failed with status ${response.status}.`,
    error.details
  );
}

let refreshing = null;

async function refreshSession() {
  const token = getRefreshToken();
  if (!token) return false;

  // Collapse parallel 401s into one refresh call.
  if (!refreshing) {
    refreshing = (async () => {
      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: token }),
      });
      if (!response.ok) {
        clearSession();
        if (sessionExpiredHandler) sessionExpiredHandler();
        return false;
      }
      const payload = await parse(response);
      setSession(payload.session);
      return true;
    })().finally(() => {
      refreshing = null;
    });
  }

  return refreshing;
}

export async function request(
  path,
  { method = 'GET', body, auth = true, retry = true, timeout = REQUEST_TIMEOUT_MS } = {}
) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const token = getAccessToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      signal: AbortSignal.timeout(timeout),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    // A sleeping free-tier API shows up here as a timeout, not a crash.
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new ApiClientError(
        0,
        'TIMEOUT',
        'The server did not answer in time. It may be waking up — try again in a moment.'
      );
    }
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Could not reach the server. Check your connection and try again.'
    );
  }

  if (response.status === 401 && auth && retry) {
    const refreshed = await refreshSession();
    if (refreshed) return request(path, { method, body, auth, retry: false });
  }

  const payload = await parse(response);

  if (!response.ok) {
    if ([502, 503, 504].includes(response.status) && !payload?.error) {
      throw new ApiClientError(
        response.status,
        'NON_JSON_RESPONSE',
        'The server is starting up or unavailable. Try again in a few seconds.'
      );
    }
    throw toError(response, payload);
  }
  return payload;
}

/* ------------------------------ endpoints ------------------------------ */
export const api = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: { email }, auth: false }),

  resetPassword: (accessToken, password) =>
    request('/auth/reset-password', { method: 'POST', body: { accessToken, password }, auth: false }),
  me: () => request('/auth/me'),

  updateProfile: (payload) => request('/users/me', { method: 'PATCH', body: payload }),
  searchUsers: (search) => request(`/users?search=${encodeURIComponent(search)}`),

  listBoards: () => request('/boards'),
  createBoard: (payload) => request('/boards', { method: 'POST', body: payload }),
  getBoard: (id) => request(`/boards/${id}`),
  updateBoard: (id, payload) => request(`/boards/${id}`, { method: 'PATCH', body: payload }),
  deleteBoard: (id) => request(`/boards/${id}`, { method: 'DELETE' }),

  addMember: (id, payload) => request(`/boards/${id}/members`, { method: 'POST', body: payload }),
  updateMemberRole: (id, userId, role) =>
    request(`/boards/${id}/members/${userId}`, { method: 'PATCH', body: { role } }),
  removeMember: (id, userId) => request(`/boards/${id}/members/${userId}`, { method: 'DELETE' }),

  createList: (boardId, payload) => request(`/boards/${boardId}/lists`, { method: 'POST', body: payload }),
  updateList: (id, payload) => request(`/lists/${id}`, { method: 'PATCH', body: payload }),
  deleteList: (id) => request(`/lists/${id}`, { method: 'DELETE' }),
  reorderLists: (boardId, orderedIds) =>
    request(`/boards/${boardId}/lists/reorder`, { method: 'PATCH', body: { orderedIds } }),

  createCard: (listId, payload) => request(`/lists/${listId}/cards`, { method: 'POST', body: payload }),
  updateCard: (id, payload) => request(`/cards/${id}`, { method: 'PATCH', body: payload }),
  deleteCard: (id) => request(`/cards/${id}`, { method: 'DELETE' }),
  moveCard: (id, payload) => request(`/cards/${id}/move`, { method: 'PATCH', body: payload }),

  createChecklist: (cardId, payload = {}) =>
    request(`/cards/${cardId}/checklists`, { method: 'POST', body: payload }),
  deleteChecklist: (id) => request(`/checklists/${id}`, { method: 'DELETE' }),
  addChecklistItem: (checklistId, text) =>
    request(`/checklists/${checklistId}/items`, { method: 'POST', body: { text } }),
  updateChecklistItem: (checklistId, itemId, payload) =>
    request(`/checklists/${checklistId}/items/${itemId}`, { method: 'PATCH', body: payload }),
  deleteChecklistItem: (checklistId, itemId) =>
    request(`/checklists/${checklistId}/items/${itemId}`, { method: 'DELETE' }),

  listLabels: (boardId) => request(`/boards/${boardId}/labels`),
  createLabel: (boardId, payload) =>
    request(`/boards/${boardId}/labels`, { method: 'POST', body: payload }),
  updateLabel: (boardId, labelId, payload) =>
    request(`/boards/${boardId}/labels/${labelId}`, { method: 'PUT', body: payload }),
  deleteLabel: (boardId, labelId) =>
    request(`/boards/${boardId}/labels/${labelId}`, { method: 'DELETE' }),
  addCardLabel: (cardId, labelId) =>
    request(`/cards/${cardId}/labels/${labelId}`, { method: 'POST' }),
  removeCardLabel: (cardId, labelId) =>
    request(`/cards/${cardId}/labels/${labelId}`, { method: 'DELETE' }),

  listComments: (cardId) => request(`/cards/${cardId}/comments`),
  addComment: (cardId, body) => request(`/cards/${cardId}/comments`, { method: 'POST', body: { body } }),
  deleteComment: (id) => request(`/comments/${id}`, { method: 'DELETE' }),
};
