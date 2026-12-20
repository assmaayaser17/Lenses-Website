/** Client-safe helpers (no database imports). */
export const isPurchasable = (p: { status: string; sellableShades: number }) => p.status === 'Active' && p.sellableShades > 0;
