"""Tier 2 Connector: ADM Autoroutes du Maroc (Hybrid Atexo PRADO orgAcronyme=e3r)."""

from __future__ import annotations

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS, fetch_prado_detail, fetch_prado_listing
import httpx


class AdmConnector(BaseSourceConnector):
    source_code = "adm"
    base_url = "https://achats.adm.co.ma"
    entry_url = (
        "https://achats.adm.co.ma/index.php"
        "?page=entreprise.EntrepriseAdvancedSearch&AllCons&searchAnnCons"
    )

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        items = fetch_prado_listing(
            entry_url=self.entry_url,
            base_url=self.base_url,
            source_code=self.source_code,
            max_pages=max_pages,
            default_org="Société Nationale des Autoroutes du Maroc",
            page_size=50,
        )
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=20.0, follow_redirects=True) as client:
            return [fetch_prado_detail(t, self.base_url, default_org="Société Nationale des Autoroutes du Maroc", client=client) for t in items]

    def fetch_detail(self, tender: NormalizedTender) -> NormalizedTender:
        return fetch_prado_detail(tender, self.base_url, default_org="Société Nationale des Autoroutes du Maroc")
