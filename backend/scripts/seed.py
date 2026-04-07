import asyncio
import uuid
from datetime import timedelta

import pandas as pd
from sqlalchemy import select, insert, update
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

from app.config import settings
from app.models import Warehouse, Dock, Route, ShipmentFact


DATASET_PATH = "/app/hack_data/датасеты/train_team_track.parquet"
DOCKS_PER_WAREHOUSE = 6  # подогнано под grid в Figma (12..19 = 8 столбцов × 6 строк)
BATCH_SIZE = 5000
WAREHOUSE_CAPACITY = 10000


async def seed():
    engine = create_async_engine(settings.database_url)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async with session_factory() as session:
        # Check if already seeded (warehouses)
        result = await session.execute(select(Warehouse).limit(1))
        if result.scalar_one_or_none():
            print("Warehouses already seeded, skipping warehouse/dock/route creation.")
            # Still need warehouse_map for possible shipment_facts seeding
            wh_result = await session.execute(select(Warehouse))
            warehouses = wh_result.scalars().all()
            warehouse_map: dict[int, uuid.UUID] = {}
            for wh in warehouses:
                # Extract office_id from warehouse name "Склад {office_id}"
                try:
                    office_id = int(wh.name.split(" ", 1)[1])
                    warehouse_map[office_id] = wh.id
                except (IndexError, ValueError):
                    pass
            df = None
        else:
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

        # --- Shipment facts ---
        sf_result = await session.execute(select(ShipmentFact).limit(1))
        if sf_result.scalar_one_or_none():
            print("shipment_facts already populated, skipping.")
        else:
            if df is None:
                print("Loading dataset for shipment_facts...")
                df = pd.read_parquet(DATASET_PATH)

            print(f"Loading {len(df):,} shipment facts into DB (batch size {BATCH_SIZE})...")

            total = len(df)
            inserted = 0

            for batch_start in range(0, total, BATCH_SIZE):
                batch_df = df.iloc[batch_start: batch_start + BATCH_SIZE]
                batch = [
                    {
                        "id": uuid.uuid4(),
                        "route_id": int(row["route_id"]),
                        "timestamp": row["timestamp"],
                        "actual_volume": float(row["target_2h"]),
                    }
                    for _, row in batch_df.iterrows()
                ]
                await session.execute(insert(ShipmentFact).values(batch))
                inserted += len(batch)

                if inserted % 100_000 == 0 or inserted == total:
                    print(f"  Inserted {inserted:,} / {total:,} rows...")

            await session.commit()
            print(f"Done loading shipment_facts: {inserted:,} rows inserted.")

            # --- Update warehouse current_load ---
            print("Updating warehouse current_load from last 2 hours of data...")
            max_ts = df["timestamp"].max()
            cutoff_ts = max_ts - timedelta(hours=2)
            recent = df[df["timestamp"] >= cutoff_ts]

            office_totals = (
                recent.groupby("office_from_id")["target_2h"].sum().to_dict()
            )

            for office_id, total_volume in office_totals.items():
                wh_id = warehouse_map.get(int(office_id))
                if wh_id is None:
                    continue
                load_pct = min((total_volume / WAREHOUSE_CAPACITY) * 100.0, 100.0)
                await session.execute(
                    update(Warehouse)
                    .where(Warehouse.id == wh_id)
                    .values(current_load=load_pct)
                )

            await session.commit()
            print(f"Updated current_load for {len(office_totals)} warehouses.")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
