export async function api(path, options = {}) {
  const res = await fetch('/api/v1' + path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Ignite-Request': '1',
      ...options.headers
    },
    ...(options.body !== undefined ? {
      body: JSON.stringify(options.body)
    } : {})
  });
  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error('Server unavailable or returned an invalid response.');
  }
  if (!res.ok) {
    const e = new Error(json.error || 'Request failed');
    e.status = res.status;
    throw e;
  }
  return json.data;
}
export const post = (path, body = {}) => api(path, {
  method: 'POST',
  body
});
export const patch = (path, body) => api(path, {
  method: 'PATCH',
  body
});
