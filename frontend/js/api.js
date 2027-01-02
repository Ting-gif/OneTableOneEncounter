// 所有呼叫後端的地方都走這支，之後要帶 JWT、換新 token 只要改這裡。
export async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await res.json();

  if (!res.ok) {
    const error = new Error(result.message);
    error.code = result.code;
    error.errors = result.errors;
    throw error;
  }
  return result.data;
}
