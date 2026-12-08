const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(apiUrl + path, {
    method, headers, body: JSON.stringify(body), signal
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    const error = new Error(data?.errors?.join(' ') || data?.message || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return data;
}
