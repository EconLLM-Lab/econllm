"""Thin Hermes tools module exporting ``register_tools`` and ``handle_propose_site_change``."""

from __future__ import annotations

if __package__:
    from .pr_tool import (
        PROPOSE_SITE_CHANGE_SCHEMA,
        TOOL_NAME,
        TOOLSET,
        handle_propose_site_change,
        propose_site_change_impl,
        register_tools,
    )
else:
    from pr_tool import (
        PROPOSE_SITE_CHANGE_SCHEMA,
        TOOL_NAME,
        TOOLSET,
        handle_propose_site_change,
        propose_site_change_impl,
        register_tools,
    )

__all__ = [
    "PROPOSE_SITE_CHANGE_SCHEMA",
    "TOOL_NAME",
    "TOOLSET",
    "handle_propose_site_change",
    "propose_site_change_impl",
    "register_tools",
]
