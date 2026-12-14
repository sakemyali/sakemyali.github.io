import { ME } from './samples.js';

export const LANES = ['cli', 'browser', 'worker', 'api'];
export const LANE_NAMES = { cli: 'CLI', browser: 'browser', worker: 'Worker', api: '42 API' };
export const START_WIRE = { campusCached: false, tokenStale: false, rejectToken: false, rateLimit: false };
export const COMMANDS = ['cluster c1', 'cluster c2', 'friends', 'me', 'campus', 'logtime', 'login'];

const RETRY_AFTER = 2;
const LOCATIONS = '/v2/campus/…/locations';
const CAMPUS_LIST = '/v2/campus';

function hop(from, to, label, kind = 'plain', path) {
  return { from, to, label, kind, path };
}

function local(lane, label, kind = 'local') {
  return hop(lane, lane, label, kind);
}

function refresh() {
  return [
    hop('cli', 'worker', 'refresh token', 'token'),
    hop('worker', 'api', 'refresh token + client secret', 'secret'),
    hop('api', 'worker', 'new access token', 'token'),
    hop('worker', 'cli', 'new access token', 'token'),
  ];
}

function attemptOnce(path, wire, steps, attempt) {
  if (wire.tokenStale) {
    steps.push(...refresh());
    wire.tokenStale = false;
    wire.rejectToken = false;
  }
  steps.push(hop('cli', 'api', `GET ${path} · Bearer`, 'token', path));
  if (wire.rateLimit) {
    wire.rateLimit = false;
    steps.push(hop('api', 'cli', `429 · Retry-After: ${RETRY_AFTER}`, 'error'));
    if (attempt === 0) steps.push(local('cli', `wait ${RETRY_AFTER} s, then retry`, 'wait'));
    return attempt === 0 ? 'retry' : '429 Too Many Requests';
  }
  if (wire.rejectToken) {
    steps.push(hop('api', 'cli', '401 · token expired', 'error'));
    if (attempt > 0) return '401 Unauthorized';
    wire.tokenStale = true;
    steps.push(local('cli', 'expire the cached token'));
    return 'retry';
  }
  return 'ok';
}

export function request(path, wire, steps, answer = '200 OK') {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const outcome = attemptOnce(path, wire, steps, attempt);
    if (outcome === 'ok') {
      steps.push(hop('api', 'cli', answer, 'plain'));
      return null;
    }
    if (outcome !== 'retry') return outcome;
  }
  return null;
}

function atCampus(wire, steps) {
  if (wire.campusCached) {
    steps.push(local('cli', 'campus list from cache', 'hit'));
  } else {
    const failure = request(CAMPUS_LIST, wire, steps, '200 · campus list');
    if (failure) return failure;
    wire.campusCached = true;
  }
  return request(LOCATIONS, wire, steps, '200 · active locations');
}

function loginSteps(wire) {
  wire.tokenStale = false;
  return {
    steps: [
      hop('cli', 'worker', 'GET /config', 'plain'),
      hop('worker', 'cli', 'client id, redirect URI', 'plain'),
      local('cli', 'listen on localhost, make a nonce', 'nonce'),
      hop('cli', 'browser', 'open the 42 sign-in page', 'plain'),
      hop('browser', 'api', '42 sign-in', 'plain'),
      hop('api', 'browser', 'redirect with a code', 'code'),
      hop('browser', 'worker', 'code to /callback', 'code'),
      hop('worker', 'api', 'code + client secret', 'secret'),
      hop('api', 'worker', 'access and refresh token', 'token'),
      hop('worker', 'browser', 'redirect to localhost', 'nonce'),
      hop('browser', 'cli', 'tokens and the nonce', 'nonce'),
      local('cli', 'nonce matches, token saved', 'hit'),
    ],
    note: 'sign-in in the browser, code swapped in the Worker, token handed to localhost',
  };
}

function noteOf(steps) {
  const paths = [...new Set(steps.filter((step) => step.path).map((step) => step.path))];
  const sent = steps.filter((step) => step.path).length;
  const parts = [];
  if (steps.some((step) => step.kind === 'hit')) parts.push('cached campus list');
  if (steps.some((step) => step.from === 'worker')) parts.push('token refreshed through the Worker');
  if (sent) parts.push(`${sent} request${sent === 1 ? '' : 's'} to ${paths.join(', ')}`);
  return parts.join(', ');
}

function requestsFor(command, wire, steps) {
  if (command === 'me') return request('/v2/me', wire, steps);
  if (command === 'logtime') return request(`/v2/users/${ME}/locations_stats`, wire, steps);
  return atCampus(wire, steps);
}

export function trace(command, wire) {
  const next = { ...wire };
  if (command === 'login') return { ...loginSteps(next), failure: null, wire: next };
  const steps = [];
  const failure = requestsFor(command, next, steps);
  return { steps, note: noteOf(steps), failure, wire: next };
}
