"""Demo seeder: создаёт разнообразные transport_requests на сегодняшний день,
чтобы экран склада показывал реалистичное расписание (а не один слот).

Запуск (изнутри docker):
    docker compose exec backend python -m scripts.seed_demo

Скрипт идемпотентен: если в БД уже есть заявки на сегодня — добавляет ещё.
"""
import asyncio
import random
from datetime import datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.config import settings
from app.models import (
    ConfirmationStatus,
    Dock,
    EventActor,
    EventType,
    ExecutionStatus,
    RequestSource,
    TransportRequest,
    TransportRequestEvent,
    Warehouse,
)
from app.services.recommendations import build_recommendation_reason


# Окно отображения сетки в UI
HOURS = list(range(12, 20))  # 12,13,...,19
SLOT_HOURS = 2

# Сценарии: (start_offset_hours, source, confirmation, execution)
# Каждый сценарий — один слот длиной SLOT_HOURS
SCENARIOS = [
    # завершённые слоты (утренние)
    {"start": 12, "source": RequestSource.auto, "conf": ConfirmationStatus.confirmed, "exec": ExecutionStatus.completed, "vc": (3, 6)},
    {"start": 12, "source": RequestSource.auto_edited, "conf": ConfirmationStatus.confirmed, "exec": ExecutionStatus.completed, "vc": (4, 8)},

    # текущие — исполняются
    {"start": 14, "source": RequestSource.auto, "conf": ConfirmationStatus.confirmed, "exec": ExecutionStatus.in_progress, "vc": (5, 10)},
    {"start": 14, "source": RequestSource.manual, "conf": ConfirmationStatus.confirmed, "exec": ExecutionStatus.scheduled, "vc": (2, 5)},

    # запланированные на скоро (auto, ждут подтверждения)
    {"start": 16, "source": RequestSource.auto, "conf": ConfirmationStatus.pending, "exec": ExecutionStatus.pending, "vc": (3, 7)},

    # вечерние — будущее, в планах
    {"start": 18, "source": RequestSource.auto, "conf": ConfirmationStatus.confirmed, "exec": ExecutionStatus.scheduled, "vc": (4, 9)},
    {"start": 18, "source": RequestSource.auto, "conf": ConfirmationStatus.pending, "exec": ExecutionStatus.pending, "vc": (3, 6)},

    # одна отменённая (демо) — попадёт куда-нибудь рандомно
    {"start": 16, "source": RequestSource.manual, "conf": ConfirmationStatus.rejected, "exec": ExecutionStatus.pending, "vc": (1, 3)},
]


async def seed_demo() -> None:
    engine = create_async_engine(settings.database_url)
    Session = async_sessionmaker(engine, expire_on_commit=False)

    today = datetime.utcnow().date()

    async with Session() as session:
        warehouses = (
            await session.execute(select(Warehouse).order_by(Warehouse.name))
        ).scalars().all()

        if not warehouses:
            print("No warehouses — run scripts/seed.py first.")
            return

        total_created = 0

        for wh in warehouses:
            docks = (
                await session.execute(
                    select(Dock).where(Dock.warehouse_id == wh.id, Dock.is_active == True).order_by(Dock.name)
                )
            ).scalars().all()
            if len(docks) == 0:
                continue

            # Каждому складу назначаем подмножество сценариев (3-6 заявок)
            chosen = random.sample(SCENARIOS, k=min(len(SCENARIOS), random.randint(4, 7)))

            # Для назначения доков случайно перемешиваем
            shuffled_docks = docks[:]
            random.shuffle(shuffled_docks)
            dock_idx = 0

            for sc in chosen:
                slot_start = datetime.combine(today, time(sc["start"], 0))
                slot_end = slot_start + timedelta(hours=SLOT_HOURS)

                # Подбираем док (по кругу)
                dock = shuffled_docks[dock_idx % len(shuffled_docks)]
                dock_idx += 1

                # Проверяем, что в этом слоте на этом доке ещё ничего нет (чтобы не дублировать)
                conflict = (
                    await session.execute(
                        select(TransportRequest.id).where(
                            TransportRequest.dock_id == dock.id,
                            TransportRequest.time_slot_start < slot_end,
                            TransportRequest.time_slot_end > slot_start,
                        ).limit(1)
                    )
                ).scalar_one_or_none()
                if conflict:
                    continue

                vc = random.randint(*sc["vc"])

                reason = build_recommendation_reason(
                    deficit=vc, overflow_risk=False, free_slot_available=True
                )

                req = TransportRequest(
                    warehouse_id=wh.id,
                    dock_id=dock.id,
                    time_slot_start=slot_start,
                    time_slot_end=slot_end,
                    vehicle_count=vc,
                    execution_status=sc["exec"],
                    confirmation_status=sc["conf"],
                    source=sc["source"],
                    recommended_vehicles=vc,
                    recommended_dock_id=dock.id,
                    recommended_slot_start=slot_start,
                    recommendation_reason=reason,
                )
                session.add(req)
                await session.flush()

                # Базовое событие created
                session.add(
                    TransportRequestEvent(
                        request_id=req.id,
                        event_type=EventType.created,
                        actor=EventActor.system if sc["source"] != RequestSource.manual else EventActor.dispatcher,
                        payload={},
                    )
                )

                if sc["source"] in (RequestSource.auto, RequestSource.auto_edited):
                    session.add(
                        TransportRequestEvent(
                            request_id=req.id,
                            event_type=EventType.recommended,
                            actor=EventActor.system,
                            payload={
                                "vehicles": vc,
                                "dock_id": str(dock.id),
                                "slot_start": slot_start.isoformat(),
                                "reason": reason,
                            },
                        )
                    )

                if sc["source"] == RequestSource.auto_edited:
                    session.add(
                        TransportRequestEvent(
                            request_id=req.id,
                            event_type=EventType.field_changed,
                            actor=EventActor.dispatcher,
                            payload={"field": "vehicle_count", "from": vc - 1, "to": vc},
                        )
                    )

                if sc["conf"] == ConfirmationStatus.confirmed:
                    session.add(
                        TransportRequestEvent(
                            request_id=req.id,
                            event_type=EventType.confirmed,
                            actor=EventActor.dispatcher,
                            payload={},
                        )
                    )
                elif sc["conf"] == ConfirmationStatus.rejected:
                    session.add(
                        TransportRequestEvent(
                            request_id=req.id,
                            event_type=EventType.rejected,
                            actor=EventActor.dispatcher,
                            payload={},
                        )
                    )

                if sc["exec"] in (
                    ExecutionStatus.scheduled,
                    ExecutionStatus.in_progress,
                    ExecutionStatus.completing,
                    ExecutionStatus.completed,
                ):
                    session.add(
                        TransportRequestEvent(
                            request_id=req.id,
                            event_type=EventType.scheduled,
                            actor=EventActor.system,
                            payload={},
                        )
                    )
                if sc["exec"] in (
                    ExecutionStatus.in_progress,
                    ExecutionStatus.completing,
                    ExecutionStatus.completed,
                ):
                    session.add(
                        TransportRequestEvent(
                            request_id=req.id,
                            event_type=EventType.started,
                            actor=EventActor.system,
                            payload={},
                        )
                    )
                if sc["exec"] == ExecutionStatus.completed:
                    session.add(
                        TransportRequestEvent(
                            request_id=req.id,
                            event_type=EventType.completed,
                            actor=EventActor.system,
                            payload={},
                        )
                    )

                total_created += 1

        await session.commit()
        print(f"Created {total_created} demo transport_requests across {len(warehouses)} warehouses.")

    await engine.dispose()


if __name__ == "__main__":
    random.seed(42)
    asyncio.run(seed_demo())
