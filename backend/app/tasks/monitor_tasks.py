from app.tasks import celery_app


@celery_app.task(name="monitor.run_prompt_check")
def run_prompt_check(prompt_id: str, engine_types: list[str] | None = None):
    """Execute a prompt monitoring check against specified AI engines."""
    # TODO: instantiate engine clients, run queries, analyze results, store in DB
    pass


@celery_app.task(name="monitor.run_scheduled_checks")
def run_scheduled_checks():
    """Run all active scheduled prompt checks (called by Celery Beat)."""
    # TODO: query active prompts, dispatch individual checks
    pass
