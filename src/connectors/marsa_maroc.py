"""Tier 2 Connector: Marsa Maroc (Exclusive outside PMMP, Atexo PRADO orgAcronyme=t5y)."""

from __future__ import annotations

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import fetch_prado_listing


class MarsaMarocConnector(BaseSourceConnector):
    source_code = "marsa_maroc"
    base_url = "https://achats.marsamaroc.co.ma"
    entry_url = (
        "https://achats.marsamaroc.co.ma/index.php"
        "?page=entreprise.EntrepriseAdvancedSearch&AllCons&searchAnnCons"
    )

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        return fetch_prado_listing(
            entry_url=self.entry_url,
            base_url=self.base_url,
            source_code=self.source_code,
            max_pages=max_pages,
            default_org="Marsa Maroc",
            page_size=50,
        )
