def build_recommendation_reason(
    *,
    deficit: int,
    overflow_risk: bool,
    free_slot_available: bool,
) -> str:
    """Rule-based текст причины рекомендации.

    Триггеры:
      - deficit > 0          → дефицит транспорта
      - overflow_risk        → риск переполнения
      - free_slot_available  → есть свободный слот в доке
    """
    if overflow_risk and deficit > 0 and free_slot_available:
        return "риск переполнения склада и доступный слот в доке"
    if overflow_risk and deficit > 0:
        return "риск переполнения склада и дефицит транспорта"
    if overflow_risk:
        return "риск переполнения склада"
    if deficit > 0:
        return "дефицит транспорта на складе"
    return "оптимизация загрузки доков"
