.PHONY: up down build logs migrate seed test shell

up:
	docker compose up -d

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f backend

migrate:
	docker compose exec backend alembic upgrade head

seed:
	docker compose exec backend python -m scripts.seed

test:
	docker compose exec backend pytest tests/ -v

shell:
	docker compose exec backend bash
