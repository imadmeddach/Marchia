"""Moroccan Decree n° 2-22-431 reference price calculator and scoped P25-P75 benchmark."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class ReferencePriceResult:
    reference_price_mad: float
    estimation_mad: float
    offers_mean_mad: float
    valid_offers: tuple[float, ...]
    abnormal_low_threshold_mad: float
    abnormal_high_threshold_mad: float | None
    best_bid_under_reference_mad: float | None


def calculate_reference_price(
    estimation_mad: float,
    offers_mad: Iterable[float],
    kind: str = "travaux",
) -> ReferencePriceResult:
    """Compute Moroccan Decree n° 2-22-431 reference price P = (s + m) / 2.

    Abnormal-offer screening before computing the mean `m`:
    - `travaux`: exclude offers > +20% or < -20% relative to estimation `s`.
    - `fournitures_services`: exclude offers < -25% relative to estimation `s`.
    """
    if estimation_mad <= 0:
        raise ValueError("estimation_mad must be positive")

    low_factor = 0.80 if kind == "travaux" else 0.75
    high_factor = 1.20 if kind == "travaux" else None

    low_limit = round(estimation_mad * low_factor, 2)
    high_limit = round(estimation_mad * high_factor, 2) if high_factor is not None else None

    raw_offers = [float(x) for x in offers_mad if x is not None and x > 0]
    valid = [
        o for o in raw_offers
        if o >= low_limit and (high_limit is None or o <= high_limit)
    ]

    offers_for_mean = valid if valid else raw_offers
    if not offers_for_mean:
        mean_m = float(estimation_mad)
    else:
        mean_m = sum(offers_for_mean) / len(offers_for_mean)

    ref_p = round((float(estimation_mad) + mean_m) / 2.0, 2)

    under_or_equal = [o for o in offers_for_mean if o <= ref_p]
    if under_or_equal:
        best_bid = max(under_or_equal)  # closest below P
    elif offers_for_mean:
        best_bid = min(offers_for_mean)  # fallback: closest above P
    else:
        best_bid = None

    return ReferencePriceResult(
        reference_price_mad=ref_p,
        estimation_mad=float(estimation_mad),
        offers_mean_mad=round(mean_m, 2),
        valid_offers=tuple(sorted(offers_for_mean)),
        abnormal_low_threshold_mad=low_limit,
        abnormal_high_threshold_mad=high_limit,
        best_bid_under_reference_mad=best_bid,
    )


@dataclass(frozen=True)
class ScopedBenchmark:
    sample_count: int
    p25: float
    p50: float
    p75: float


def _percentile(sorted_vals: list[float], q: float) -> float:
    if len(sorted_vals) == 1:
        return sorted_vals[0]
    pos = q * (len(sorted_vals) - 1)
    lo = int(pos)
    hi = min(lo + 1, len(sorted_vals) - 1)
    frac = pos - lo
    return sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac


def compute_scoped_band(amounts_mad: Iterable[float]) -> ScopedBenchmark | None:
    """Compute scoped P25, P50 (median), and P75 from comparable historical amounts."""
    vals = sorted(float(x) for x in amounts_mad if x is not None and x > 0)
    if not vals:
        return None
    return ScopedBenchmark(
        sample_count=len(vals),
        p25=round(_percentile(vals, 0.25), 2),
        p50=round(_percentile(vals, 0.50), 2),
        p75=round(_percentile(vals, 0.75), 2),
    )
