import { Calculator, ChevronDown, ChevronUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type MarketKind = 'travaux' | 'fournitures_services';

interface DecreeCalculatorProps {
  estimationMad?: string | number | null;
  currency?: string;
}

function parsePositiveNumber(raw: string): number | null {
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

function formatAmount(value: number, currency = 'MAD'): string {
  const suffix = currency === 'MAD' ? 'DH' : currency;
  return `${value.toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ${suffix}`;
}

function toInitialEstimationString(val: string | number | null | undefined): string {
  if (val === null || val === undefined || val === '') return '';
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '';
  return String(Math.round(num * 100) / 100);
}

export function DecreeCalculator({ estimationMad, currency = 'MAD' }: DecreeCalculatorProps) {
  const [expanded, setExpanded] = useState(true);
  const [marketKind, setMarketKind] = useState<MarketKind>('travaux');
  const [estimationInput, setEstimationInput] = useState(() =>
    toInitialEstimationString(estimationMad)
  );
  const [offerInputs, setOfferInputs] = useState<string[]>(['', '', '']);

  useEffect(() => {
    setEstimationInput(toInitialEstimationString(estimationMad));
  }, [estimationMad]);

  const estimation = parsePositiveNumber(estimationInput);

  const calculation = useMemo(() => {
    if (!estimation) return null;

    const lowFactor = marketKind === 'travaux' ? 0.8 : 0.75;
    const highFactor = marketKind === 'travaux' ? 1.2 : null;

    const lowThreshold = Math.round(estimation * lowFactor * 100) / 100;
    const highThreshold =
      highFactor !== null ? Math.round(estimation * highFactor * 100) / 100 : null;

    const parsedOffers = offerInputs
      .map((raw, idx) => ({ idx, amount: parsePositiveNumber(raw) }))
      .filter((o): o is { idx: number; amount: number } => o.amount !== null);

    const validOffers = parsedOffers.filter(
      (o) => o.amount >= lowThreshold && (highThreshold === null || o.amount <= highThreshold)
    );

    const fallbackUsed = parsedOffers.length > 0 && validOffers.length === 0;
    const offersForMean = validOffers.length > 0 ? validOffers : parsedOffers;

    const meanM =
      offersForMean.length > 0
        ? offersForMean.reduce((acc, o) => acc + o.amount, 0) / offersForMean.length
        : estimation;

    const referencePrice = Math.round(((estimation + meanM) / 2) * 100) / 100;
    const roundedMeanM = Math.round(meanM * 100) / 100;

    const underOrEqual = offersForMean.filter((o) => o.amount <= referencePrice);
    let bestBid: number | null = null;
    if (underOrEqual.length > 0) {
      bestBid = Math.max(...underOrEqual.map((o) => o.amount));
    } else if (offersForMean.length > 0) {
      bestBid = Math.min(...offersForMean.map((o) => o.amount));
    }

    return {
      lowThreshold,
      highThreshold,
      parsedCount: parsedOffers.length,
      validCount: validOffers.length,
      fallbackUsed,
      meanM: roundedMeanM,
      referencePrice,
      bestBid,
    };
  }, [estimation, marketKind, offerInputs]);

  function updateOffer(index: number, value: string) {
    setOfferInputs((prev) => prev.map((item, i) => (i === index ? value : item)));
  }

  function addOfferRow() {
    setOfferInputs((prev) => [...prev, '']);
  }

  function removeOfferRow(index: number) {
    setOfferInputs((prev) => (prev.length <= 1 ? [''] : prev.filter((_, i) => i !== index)));
  }

  function handleReset() {
    setEstimationInput(toInitialEstimationString(estimationMad));
    setOfferInputs(['', '', '']);
  }

  return (
    <section className="rounded-xl bg-white/[0.04] border border-white/[0.09] p-4 sm:p-5 flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2.5 text-left min-w-0 flex-1"
        >
          <span className="w-8 h-8 rounded-lg bg-[#1B3028] border border-[#2E5244] text-[#FACC15] inline-flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4" />
          </span>
          <span className="flex flex-col min-w-0">
            <span className="text-[13.5px] font-semibold text-[#F4F4F2] truncate">
              Calculateur Décret n° 2-22-431
            </span>
            <span className="text-[12px] text-[#8F9490] truncate">
              Prix de référence P = (s + m) / 2
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? 'Réduire le calculateur' : 'Déplier le calculateur'}
          className="rounded-lg p-1.5 text-[#8F9490] hover:bg-white/[0.06] hover:text-[#F4F4F2] transition-colors shrink-0"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {expanded && (
        <div className="flex flex-col gap-3.5 pt-3 border-t border-white/[0.09]">
          {/* Market type selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] p-1">
            <button
              type="button"
              onClick={() => setMarketKind('travaux')}
              className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                marketKind === 'travaux'
                  ? 'bg-[#1B3028] border border-[#2E5244] text-[#F4F4F2]'
                  : 'border border-transparent text-[#8F9490] hover:text-[#F4F4F2]'
              }`}
            >
              Travaux (-20% / +20%)
            </button>
            <button
              type="button"
              onClick={() => setMarketKind('fournitures_services')}
              className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                marketKind === 'fournitures_services'
                  ? 'bg-[#1B3028] border border-[#2E5244] text-[#F4F4F2]'
                  : 'border border-transparent text-[#8F9490] hover:text-[#F4F4F2]'
              }`}
            >
              Fournitures &amp; Services (-25%)
            </button>
          </div>

          {/* Estimation administrative (s) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="decree-estimation-input"
                className="text-[12.5px] font-medium text-[#8F9490]"
              >
                Estimation administrative s ({currency === 'MAD' ? 'DH' : currency})
              </label>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-[12px] text-[#8F9490] hover:text-[#FACC15] transition-colors shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Réinitialiser</span>
              </button>
            </div>
            <input
              id="decree-estimation-input"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={estimationInput}
              onChange={(e) => setEstimationInput(e.target.value)}
              placeholder="Ex. 1 200 000"
              className="w-full rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-2 text-[13.5px] font-medium text-[#F4F4F2] tabular-nums placeholder:text-[#8F9490]/60 focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
            />

            {calculation && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#8F9490] tabular-nums pt-0.5"
                dir="ltr"
              >
                <span>
                  Seuil bas ({marketKind === 'travaux' ? '-20%' : '-25%'}) :{' '}
                  <strong className="font-medium text-[#F4F4F2]">
                    {formatAmount(calculation.lowThreshold, currency)}
                  </strong>
                </span>
                <span>
                  {calculation.highThreshold !== null ? (
                    <>
                      Seuil haut (+20%) :{' '}
                      <strong className="font-medium text-[#F4F4F2]">
                        {formatAmount(calculation.highThreshold, currency)}
                      </strong>
                    </>
                  ) : (
                    'Sans plafond (+)'
                  )}
                </span>
              </div>
            )}
          </div>

          {/* Concurrent offers */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[#8F9490]">
                Offres concurrentes ({currency === 'MAD' ? 'DH' : currency})
              </span>
              <button
                type="button"
                onClick={addOfferRow}
                className="inline-flex items-center gap-1 rounded-md bg-[#1B3028] border border-[#2E5244] text-[#FACC15] px-2.5 py-1 text-[12px] font-medium hover:bg-[#234035] transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter une offre</span>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {offerInputs.map((val, idx) => {
                const parsed = parsePositiveNumber(val);
                let statusBadge: { label: string; className: string } | null = null;
                if (calculation && parsed !== null) {
                  if (parsed < calculation.lowThreshold) {
                    statusBadge = {
                      label: `Anormalement basse (< ${marketKind === 'travaux' ? '-20%' : '-25%'})`,
                      className: 'bg-red-500/15 text-red-300 border border-red-500/30',
                    };
                  } else if (
                    calculation.highThreshold !== null &&
                    parsed > calculation.highThreshold
                  ) {
                    statusBadge = {
                      label: 'Excessive (> +20%)',
                      className: 'bg-[#FACC15]/15 text-[#FACC15] border border-[#FACC15]/30',
                    };
                  } else {
                    statusBadge = {
                      label: 'Retenue',
                      className: 'bg-[#1B3028] text-[#6EE7B7] border border-[#2E5244]',
                    };
                  }
                }

                return (
                  <div key={idx} className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-[#8F9490] w-12 sm:w-14 shrink-0 tabular-nums">
                        Offre {idx + 1}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        dir="ltr"
                        value={val}
                        onChange={(e) => updateOffer(idx, e.target.value)}
                        placeholder="Montant en DH"
                        aria-label={`Offre concurrente ${idx + 1}`}
                        className="flex-1 min-w-0 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] text-[#F4F4F2] tabular-nums placeholder:text-[#8F9490]/60 focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeOfferRow(idx)}
                        aria-label={`Supprimer l'offre ${idx + 1}`}
                        className="rounded-lg p-1.5 text-[#8F9490] hover:bg-red-500/15 hover:text-red-300 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {statusBadge && (
                      <div className="ps-14 sm:ps-16">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Calculation output */}
          {!calculation ? (
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3.5 text-[12.5px] text-[#8F9490]">
              Renseignez une estimation administrative positive pour calculer les seuils (
              {marketKind === 'travaux' ? '-20% / +20%' : '-25%'}) et le prix de référence P.
            </div>
          ) : (
            <div className="rounded-xl bg-[#1B3028]/30 border border-[#2E5244]/80 p-3.5 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.09]">
                <span className="text-[12.5px] font-medium text-[#F4F4F2]">
                  Prix de référence P = (s + m) / 2
                </span>
                <span
                  className="text-[15px] font-semibold text-[#FACC15] tabular-nums"
                  dir="ltr"
                >
                  {formatAmount(calculation.referencePrice, currency)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[#8F9490]">Moyenne valide m</span>
                  <span className="font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
                    {formatAmount(calculation.meanM, currency)}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[#8F9490]">Offres retenues</span>
                  <span className="font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
                    {calculation.parsedCount === 0
                      ? '0 (m = s)'
                      : `${calculation.validCount} / ${calculation.parsedCount}`}
                  </span>
                </div>
                {calculation.bestBid !== null && (
                  <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/[0.09]">
                    <span className="text-[#8F9490]">Offre la plus proche ≤ P</span>
                    <span className="font-semibold text-[#6EE7B7] tabular-nums" dir="ltr">
                      {formatAmount(calculation.bestBid, currency)}
                    </span>
                  </div>
                )}
              </div>

              {calculation.fallbackUsed && (
                <p className="text-[12px] text-[#FACC15] bg-[#FACC15]/10 border border-[#FACC15]/25 rounded-lg px-2.5 py-1.5">
                  Toutes les offres saisies sont hors seuils : calcul effectué sur l&apos;ensemble des offres saisies.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
