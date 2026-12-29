"""Base contracts for Marchia source connectors."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any


@dataclass
class NormalizedDocument:
    doc_type: str  # 'avis' | 'dce' | 'cps' | 'bpu' | 'pv' | 'result' | 'modificatif'
    title: str
    source_url: str
    mime_type: str | None = None
    size_bytes: int | None = None


@dataclass
class NormalizedOffer:
    bidder_name: str
    lot_no: str = "1"
    statut_enveloppe_1: str | None = None
    statut_technique: str | None = None
    statut_financier: str | None = None
    offre_avant_mad: float | None = None
    offre_apres_mad: float | None = None
    is_winner: bool = False
    rang: int | None = None
    ex_aequo: bool = False
    award_date: str | None = None
    extra_json: dict[str, Any] = field(default_factory=dict)


@dataclass
class NormalizedTender:
    source_code: str
    external_id: str
    title: str
    source_url: str
    tender_kind: str = "ao"  # 'ao' | 'bdc' | 'donor' | 'concession'
    procedure_type: str | None = None
    reference: str | None = None
    buyer_name: str | None = None
    location_raw: str | None = None
    published_at: datetime | None = None
    deadline_at: datetime | None = None
    estimation_mad: float | None = None
    caution_mad: float | None = None
    currency: str = "MAD"
    status: str = "open"  # 'open' | 'modified' | 'cancelled' | 'awarded' | 'closed' | 'unsuccessful'
    lots_count: int = 1
    category_raw: str | None = None
    domain_raw: str | None = None
    extra_json: dict[str, Any] = field(default_factory=dict)
    documents: list[NormalizedDocument] = field(default_factory=list)
    offers: list[NormalizedOffer] = field(default_factory=list)


class BaseSourceConnector(ABC):
    """Source-agnostic adapter implemented once per portal."""

    source_code: str

    @abstractmethod
    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        """Fetch and normalize active/recent tenders from the portal listing."""

    def fetch_detail(self, tender: NormalizedTender) -> NormalizedTender:
        """Optionally enrich a discovered tender with detail page fields/docs."""
        return tender

    def fetch_results(self, max_pages: int = 1) -> list[NormalizedTender]:
        """Optionally fetch PV/award results."""
        return []
