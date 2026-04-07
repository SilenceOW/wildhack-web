import logging
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    ConfirmationStatus,
    EventActor,
    EventType,
    ExecutionStatus,
    TransportRequest,
    TransportRequestEvent,
)

logger = logging.getLogger(__name__)

COMPLETING_TAIL = timedelta(minutes=15)


def _next_status(req: TransportRequest, now: datetime) -> ExecutionStatus | None:
    """Return new execution_status if it should change, else None."""
    if req.confirmation_status != ConfirmationStatus.confirmed:
        return None

    current = req.execution_status
    if now < req.time_slot_start:
        target = ExecutionStatus.scheduled
    elif now < req.time_slot_end - COMPLETING_TAIL:
        target = ExecutionStatus.in_progress
    elif now < req.time_slot_end:
        target = ExecutionStatus.completing
    else:
        target = ExecutionStatus.completed

    return target if target != current else None


_TRANSITION_EVENT = {
    ExecutionStatus.scheduled: EventType.scheduled,
    ExecutionStatus.in_progress: EventType.started,
    ExecutionStatus.completing: None,
    ExecutionStatus.completed: EventType.completed,
}


async def tick_execution_statuses(session: AsyncSession) -> int:
    """Recalculate execution_status for all confirmed requests. Returns count of changes."""
    now = datetime.utcnow()
    rows = (await session.execute(
        select(TransportRequest).where(
            TransportRequest.confirmation_status == ConfirmationStatus.confirmed,
            TransportRequest.execution_status != ExecutionStatus.completed,
        )
    )).scalars().all()

    changes = 0
    for req in rows:
        new_status = _next_status(req, now)
        if new_status is None:
            continue
        req.execution_status = new_status
        evt_type = _TRANSITION_EVENT.get(new_status)
        if evt_type is not None:
            session.add(TransportRequestEvent(
                request_id=req.id,
                event_type=evt_type,
                actor=EventActor.system,
                payload={},
            ))
        changes += 1

    if changes:
        await session.commit()
    logger.info("execution_status tick: %d transitions", changes)
    return changes
