"""Tier 1 Connector: PMMP Appels d'offres (marchespublics.gov.ma PRADO)."""

from __future__ import annotations

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import fetch_prado_detail, fetch_prado_listing


class PmmpAoConnector(BaseSourceConnector):
    source_code = "pmmp_ao"
    base_url = "https://www.marchespublics.gov.ma"
    entry_url = (
        "https://www.marchespublics.gov.ma/index.php"
        "?page=entreprise.EntrepriseAdvancedSearch&AllCons&EnCours&searchAnnCons"
    )

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        return fetch_prado_listing(
            entry_url=self.entry_url,
            base_url=self.base_url,
            source_code=self.source_code,
            max_pages=max_pages,
            page_size=50,
        )

    def fetch_detail(self, tender: NormalizedTender) -> NormalizedTender:
        return fetch_prado_detail(tender, self.base_url)
