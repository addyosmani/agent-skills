export async function fetchAssignedOrders(init?: RequestInit) {
  const response = await fetch('/api/orders', {
    ...init,
    credentials: 'include'
  });
  if (!response.ok) {
    throw new Error(`Orders request failed: ${response.status}`);
  }
  return response.json();
}
