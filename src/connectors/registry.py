"""Connector registry for Marchia sources."""

from __future__ import annotations

from src.connectors.adm import AdmConnector
from src.connectors.afdb import AfdbConnector
from src.connectors.base import BaseSourceConnector
from src.connectors.bkam import BkamConnector
from src.connectors.ebrd import EbrdConnector
from src.connectors.fst_usmba import FstUsmbaConnector
from src.connectors.iam import IamConnector
from src.connectors.marsa_maroc import MarsaMarocConnector
from src.connectors.onee import OneeConnector
from src.connectors.pmmp_ao import PmmpAoConnector
from src.connectors.pmmp_bdc import PmmpBdcConnector
from src.connectors.poste_ma import PosteMaConnector
from src.connectors.ram import RamConnector
from src.connectors.redal import RedalConnector
from src.connectors.srm_sm import SrmSmConnector
from src.connectors.tangermed import TangerMedConnector
from src.connectors.ungm import UngmConnector
from src.connectors.worldbank import WorldBankConnector

CONNECTORS: dict[str, type[BaseSourceConnector]] = {
    "pmmp_ao": PmmpAoConnector,
    "pmmp_bdc": PmmpBdcConnector,
    "marsa_maroc": MarsaMarocConnector,
    "bkam": BkamConnector,
    "iam": IamConnector,
    "ram": RamConnector,
    "tangermed": TangerMedConnector,
    "onee": OneeConnector,
    "adm": AdmConnector,
    "redal": RedalConnector,
    "srm_sm": SrmSmConnector,
    "poste_ma": PosteMaConnector,
    "fst_usmba": FstUsmbaConnector,
    "worldbank": WorldBankConnector,
    "ungm": UngmConnector,
    "afdb": AfdbConnector,
    "ebrd": EbrdConnector,
}


def get_connector(code: str) -> BaseSourceConnector:
    if code not in CONNECTORS:
        raise ValueError(f"Unknown or unimplemented connector: {code}. Available: {sorted(CONNECTORS)}")
    return CONNECTORS[code]()
