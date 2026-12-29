"""Hermes plugin entry point for EconLLM Lab Discord -> content PR tool."""

from __future__ import annotations

if __package__:
    from .pr_tool import register_tools
else:
    from pr_tool import register_tools


def register(ctx) -> None:
    """Register the ``propose_site_change`` tool via the Hermes plugin API."""
    register_tools(ctx)


__all__ = ["register", "register_tools"]
