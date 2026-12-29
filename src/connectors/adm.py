"""Tier 2 Connector: ADM Autoroutes du Maroc (Hybrid Atexo PRADO orgAcronyme=e3r)."""

from __future__ import annotations

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import fetch_prado_listing


class AdmConnector(BaseSourceConnector):
    source_code = "adm"
    base_url = "https://achats.adm.co.ma"
    entry_url = (
        "https://achats.adm.co.ma/index.php"
        "?page=entreprise.EntrepriseAdvancedSearch&AllCons&searchAnnCons"
    )

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        return fetch_prado_listing(
            entry_url=self.entry_url,
            base_url=self.base_url,
            source_code=self.source_code,
            max_pages=max_pages,
            default_org="Société Nationale des Autoroutes du Maroc",
            page_size=50,
        )
