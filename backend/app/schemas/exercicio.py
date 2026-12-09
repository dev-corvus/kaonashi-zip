from typing import Any, Literal

from pydantic import BaseModel, Field


class ExerciseAction(BaseModel):
    action: Literal[
        "set_member_name",
        "advance_round",
        "activate_contingency",
        "validate_read_only",
        "set_recovery_criterion",
        "toggle_notifications",
        "save_decision",
        "approve_decision",
        "add_improvement",
        "toggle_improvement",
        "remove_improvement",
        "reset",
    ]
    payload: dict[str, Any] = Field(default_factory=dict)

