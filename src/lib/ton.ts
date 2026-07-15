export const TONCENTER_TESTNET = 'https://testnet.toncenter.com/api/v2';

export type TonBalanceResult = {
  ok: true;
  balance: string;
} | {
  ok: false;
  error: string;
};

export type FeeSource = {
  in_fwd_fee: number;
  storage_fee: number;
  gas_fee: number;
  fwd_fee: number;
};

export type FeeEstimate = {
  source_fees: FeeSource;
  destination_fees: FeeSource;
  total: number;
};

async function callToncenter<T>(
  method: string,
  params: Record<string, string | number | boolean>,
): Promise<T> {
  const url = new URL(`${TONCENTER_TESTNET}/${method}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: { accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`toncenter HTTP ${res.status}`);
  }
  const data = (await res.json()) as { ok?: boolean; result?: T; error?: string };
  if (!data.ok || data.result === undefined) {
    throw new Error(data.error ?? 'toncenter returned non-ok response');
  }
  return data.result;
}

export async function getTonBalance(address: string): Promise<string> {
  const result = await callToncenter<{ balance: string }>('getAddressBalance', {
    address,
  }).catch(async () => {
    const url = `${TONCENTER_TESTNET}/getAddressBalance?address=${encodeURIComponent(address)}`;
    const res = await fetch(url, { method: 'GET', headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`toncenter HTTP ${res.status}`);
    const data = (await res.json()) as { ok?: boolean; result?: string };
    if (!data.ok || typeof data.result !== 'string') {
      throw new Error('toncenter returned non-ok response');
    }
    return data.result;
  });
  return typeof result === 'string' ? result : (result as { balance: string }).balance;
}

export async function estimateFee(
  address: string,
  body?: string,
): Promise<FeeEstimate> {
  return callToncenter<FeeEstimate>('estimateFee', {
    address,
    body: body ?? '',
    method: 'estimateFee',
  });
}
