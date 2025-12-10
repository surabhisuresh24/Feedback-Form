# feedback_app/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    PublicBranches, PublicCourses, PublicBatches, PublicFaculties,
    FeedbackViewSet, FeedbackResponseViewSet,
    SubadminBranchViewSet, SubadminCourseViewSet, SubadminBatchViewSet, SubadminFacultyViewSet,
)

# ⬇️ import the bulk upload/template views from subadmin_views
from .subadmin_views import BulkUploadView, BulkTemplateView

router = DefaultRouter()

# Public
router.register(r"feedback-responses", FeedbackResponseViewSet, basename="feedback-responses")
router.register(r"feedback", FeedbackViewSet, basename="feedback")

# Sub-admin CRUD
router.register(r"subadmin/branches",  SubadminBranchViewSet, basename="subadmin-branches")
router.register(r"subadmin/courses",   SubadminCourseViewSet, basename="subadmin-courses")
router.register(r"subadmin/batches",   SubadminBatchViewSet,  basename="subadmin-batches")
router.register(r"subadmin/faculties", SubadminFacultyViewSet, basename="subadmin-faculties")
# Alias so /subadmin/faculty/ also works
router.register(r"subadmin/faculty",   SubadminFacultyViewSet, basename="subadmin-faculty")

urlpatterns = [
    # Public read-only lists for the website form
    path("public/branches/",  PublicBranches.as_view()),
    path("public/courses/",   PublicCourses.as_view()),
    path("public/batches/",   PublicBatches.as_view()),
    path("public/faculties/", PublicFaculties.as_view()),

    # Router endpoints
    path("", include(router.urls)),

    # ⬇️ NEW: Sub-admin Bulk Upload + Template download
    path("subadmin/bulk-upload/", BulkUploadView.as_view(), name="bulk-upload"),
    path("subadmin/bulk-upload/template/", BulkTemplateView.as_view(), name="bulk-upload-template"),
]
