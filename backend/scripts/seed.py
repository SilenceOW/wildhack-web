import asyncio
import uuid

import pandas as pd
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

from app.config import settings
from app.models import Base, Warehouse, Dock, Route


DATASET_PATH = "/app/hack_data/датасеты/train_team_track.parquet"
DOCKS_PER_WAREHOUSE = 4


async def seed():
    engine = create_async_engine(settings.database_url)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async with session_factory() as session:
        # Check if already seeded
        result = await session.execute(select(Warehouse).limit(1))
        if result.scalar_one_or_none():
            print("Database already seeded, skipping.")
            return

        df = pd.read_parquet(DATASET_PATH)

        # Create warehouses from unique office_from_id
        office_ids = sorted(df["office_from_id"].unique())
        warehouse_map: dict[int, uuid.UUID] = {}

        for office_id in office_ids:
            wh = Warehouse(
                name=f"Склад {office_id}",
                capacity=10000,
                current_load=0,
            )
            session.add(wh)
            await session.flush()
            warehouse_map[office_id] = wh.id

            # Create docks for each warehouse
            for i in range(1, DOCKS_PER_WAREHOUSE + 1):
                dock = Dock(
                    warehouse_id=wh.id,
                    name=f"Док {i}",
                    is_active=True,
                )
                session.add(dock)

        # Create routes
        route_warehouse = (
            df[["route_id", "office_from_id"]]
            .drop_duplicates()
            .sort_values("route_id")
        )
        for _, row in route_warehouse.iterrows():
            route = Route(
                id=int(row["route_id"]),
                warehouse_id=warehouse_map[int(row["office_from_id"])],
                name=f"Маршрут {int(row['route_id'])}",
            )
            session.add(route)

        await session.commit()
        print(
            f"Seeded {len(office_ids)} warehouses, "
            f"{len(office_ids) * DOCKS_PER_WAREHOUSE} docks, "
            f"{len(route_warehouse)} routes."
        )

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
