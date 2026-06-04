from app.tasks import celery_app


@celery_app.task(name="report.generate_report")
def generate_report_task(project_id: str, report_type: str, date_range: dict):
    """Generate a GEO performance report for a project."""
    # TODO: aggregate monitoring data, generate report, save PDF
    pass


@celery_app.task(name="report.send_scheduled_reports")
def send_scheduled_reports():
    """Send scheduled reports via email (called by Celery Beat)."""
    # TODO: query pending report subscriptions, generate and send
    pass
