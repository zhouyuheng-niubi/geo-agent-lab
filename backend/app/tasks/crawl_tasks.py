from app.tasks import celery_app


@celery_app.task(name="crawl.crawl_url")
def crawl_url_task(url: str, knowledge_base_id: str):
    """Crawl a URL and ingest content into a knowledge base."""
    # TODO: crawl URL, process content, embed, store
    pass


@celery_app.task(name="crawl.run_scheduled_crawls")
def run_scheduled_crawls():
    """Run all active scheduled crawl tasks (called by Celery Beat)."""
    # TODO: query active crawl tasks, dispatch individual crawls
    pass
