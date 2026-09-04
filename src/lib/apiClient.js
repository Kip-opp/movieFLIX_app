async function request(url, { signal } = {}) {
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.error || '';
    } catch {
      detail = await response.text().catch(() => '');
    }
    const err = new Error(detail || `Request failed with ${response.status}`);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export async function getJson(url, { signal } = {}) {
  return request(url, { signal });
}

export async function getText(url, { signal } = {}) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }
  return response.text();
}

export default request;