'use client';

import { Calculator } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTonAddress } from '@tonconnect/ui-react';
import { Header } from '@/ui/components/Header';
import { Badge, Button, Card, FieldLabel } from '@/ui/components/ui';
import {
  explorerAddress,
  formatTon,
  isFriendlyAddress,
  isRawAddress,
  shortAddress,
} from '@/ui/format';
import { estimateFee, type FeeEstimate } from '@/lib/ton';

const DEFAULT_RECIPIENT = 'UQBlrUfFwTfLyFm1z4EjlbYje9yIu0jLQG7mP1VbBB9F1dCq';

export default function FeeEstimatorPage() {
  const userAddress = useTonAddress();
  const [recipient, setRecipient] = useState(DEFAULT_RECIPIENT);
  const [comment, setComment] = useState('hello from fee estimator');
  const [estimate, setEstimate] = useState<FeeEstimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ownEstimate, setOwnEstimate] = useState<FeeEstimate | null>(null);
  const [ownLoading, setOwnLoading] = useState(false);
  const [ownError, setOwnError] = useState<string | null>(null);

  useEffect(() => {
    if (!userAddress) {
      setOwnEstimate(null);
      setOwnError(null);
      return;
    }
    let cancelled = false;
    setOwnLoading(true);
    setOwnError(null);
    estimateFee(userAddress, comment)
      .then((est) => {
        if (!cancelled) setOwnEstimate(est);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setOwnError(err instanceof Error ? err.message : 'Failed to estimate fee.');
      })
      .finally(() => {
        if (!cancelled) setOwnLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userAddress, comment]);

  async function handleEstimate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEstimate(null);
    const trimmed = recipient.trim();
    if (!isFriendlyAddress(trimmed) && !isRawAddress(trimmed)) {
      setError('Enter a valid TON address (raw or user-friendly).');
      return;
    }
    setLoading(true);
    try {
      const est = await estimateFee(trimmed, comment.trim() || undefined);
      setEstimate(est);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to estimate fee.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-10">
        <div className="rounded-2xl border border-line bg-gradient-to-br from-brand-50 via-paper to-accent-50 px-6 py-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge>TON testnet</Badge>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Gas oracle
            </span>
          </div>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink">
            TON Fee Estimator
          </h1>
          <p className="mt-2 max-w-2xl text-ink-soft">
            Estimate the network fee for a simple TON transfer using toncenter. Connect a wallet to verify the signer path.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
              Inputs
            </p>
            <form onSubmit={handleEstimate} className="mt-3 space-y-3">
              <FieldLabel htmlFor="addr">Recipient address</FieldLabel>
              <input
                id="addr"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="EQ… or UQ… or 0:abc…"
                spellCheck={false}
                autoComplete="off"
                className="field tnum"
              />

              <FieldLabel htmlFor="comment">Comment (optional)</FieldLabel>
              <input
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="text comment embedded in the message"
                spellCheck={false}
                className="field"
              />

              <Button type="submit" disabled={loading} className="w-full">
                <Calculator className="h-4 w-4" />
                {loading ? 'Estimating…' : 'Estimate fee'}
              </Button>
            </form>

            {error && (
              <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{error}</p>
            )}
          </Card>

          <div className="space-y-4">
            {!estimate && !error && (
              <Card className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-700">
                  <Calculator className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-medium text-ink">Awaiting estimate</p>
                <p className="mt-1 max-w-xs text-xs text-ink-soft">
                  Enter a recipient and run the oracle to see forward, gas and storage fees broken down.
                </p>
              </Card>
            )}

            {estimate && (
              <>
                <Card className="border-brand-100 bg-gradient-to-br from-brand-50 to-paper">
                  <p className="text-xs uppercase tracking-wider text-ink-soft">Recipient</p>
                  <a
                    href={explorerAddress(recipient.trim())}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block font-medium text-brand-700 hover:text-brand-800"
                  >
                    {shortAddress(recipient.trim(), 6, 4)}
                  </a>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand-700">
                    Total fee
                  </p>
                  <p className="mt-1 font-display text-4xl font-bold text-ink tnum">
                    {formatTon(String(estimate.total))} <span className="text-xl font-medium text-ink-soft">TON</span>
                  </p>
                  <p className="mt-1 text-xs text-ink-soft tnum">
                    {estimate.total.toLocaleString()} nano TON
                  </p>
                </Card>

                <FeeBreakdown title="Source wallet" fees={estimate.source_fees} />
                <FeeBreakdown title="Destination wallet" fees={estimate.destination_fees} />
              </>
            )}
          </div>
        </div>

        {userAddress && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-paper-deep px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-brand-700">
                <Calculator className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-ink-soft">Your connected wallet</p>
                <p className="font-medium text-ink tnum">{shortAddress(userAddress, 6, 4)}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-bold text-ink tnum">
                {ownLoading
                  ? '—'
                  : ownError
                    ? '—'
                    : ownEstimate
                      ? `${formatTon(String(ownEstimate.total))} TON`
                      : '—'}
              </p>
              <p className="text-xs text-ink-soft">
                {ownError ?? 'Outgoing transfer fee · TON testnet'}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function FeeBreakdown({ title, fees }: { title: string; fees: FeeEstimate['source_fees'] }) {
  const rows: Array<[string, number]> = [
    ['Forward fee', fees.fwd_fee],
    ['Gas fee', fees.gas_fee],
    ['Storage fee', fees.storage_fee],
    ['In forward fee', fees.in_fwd_fee],
  ];
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3">
      <p className="text-sm font-medium text-ink">{title}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="tnum text-ink">{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
