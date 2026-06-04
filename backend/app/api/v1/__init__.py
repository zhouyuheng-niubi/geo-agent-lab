from fastapi import APIRouter

from app.api.v1.auth import router as auth_router
from app.api.v1.projects import router as projects_router
from app.api.v1.knowledge import router as knowledge_router
from app.api.v1.agents import router as agents_router
from app.api.v1.monitoring import router as monitoring_router
from app.api.v1.content import router as content_router
from app.api.v1.reports import router as reports_router
from app.api.v1.simulator import router as simulator_router
from app.api.v1.geo_health import router as geo_health_router
from app.api.v1.billing import router as billing_router
from app.api.v1.competitor import router as competitor_router
from app.api.v1.multimodal import router as multimodal_router

router = APIRouter()

router.include_router(auth_router, prefix="/auth", tags=["认证"])
router.include_router(projects_router, prefix="/projects", tags=["项目管理"])
router.include_router(knowledge_router, prefix="/knowledge", tags=["知识库"])
router.include_router(agents_router, prefix="/agents", tags=["Agent 管理"])
router.include_router(monitoring_router, prefix="/monitoring", tags=["AI 可见性监控"])
router.include_router(content_router, prefix="/content", tags=["内容优化"])
router.include_router(reports_router, prefix="/reports", tags=["报告中心"])
router.include_router(simulator_router, prefix="/simulator", tags=["AI 搜索模拟器"])
router.include_router(geo_health_router, prefix="/geo-health", tags=["GEO 健康体检"])
router.include_router(billing_router, prefix="/billing", tags=["用量与计费"])
router.include_router(competitor_router, prefix="/competitor", tags=["竞品情报雷达"])
router.include_router(multimodal_router, prefix="/multimodal", tags=["多模态分析"])
