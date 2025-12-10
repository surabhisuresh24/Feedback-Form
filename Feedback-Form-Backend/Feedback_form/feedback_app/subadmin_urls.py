# feedback_app/subadmin_urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .subadmin_views import (
    BranchVS, CourseVS, BatchVS, FacultyVS,
    BulkUploadView, BulkTemplateView,
)

router = DefaultRouter()
router.register(r'branches', BranchVS, basename='branches')
router.register(r'courses',  CourseVS,  basename='courses')
router.register(r'batches',  BatchVS,   basename='batches')
router.register(r'faculty',  FacultyVS, basename='faculty')

urlpatterns = [
    path('', include(router.urls)),
    path('bulk-upload/', BulkUploadView.as_view(), name='bulk-upload'),
    path('bulk-upload/template/', BulkTemplateView.as_view(), name='bulk-upload-template'),
]
