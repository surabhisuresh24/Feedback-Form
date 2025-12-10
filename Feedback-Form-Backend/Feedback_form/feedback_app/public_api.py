# feedback_app/public_api.py
from rest_framework import generics, permissions
from django.db.models import Q

from .models import Branch, Course, Batch, Faculty
from .serializers import (
    BranchSerializer,
    CourseSerializer,
    BatchSerializer,
    FacultySerializer,
)


class AllowAnyList(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []


class PublicBranches(AllowAnyList):
    queryset = Branch.objects.order_by("name")
    serializer_class = BranchSerializer


class PublicCourses(AllowAnyList):
    serializer_class = CourseSerializer

    def get_queryset(self):
        qs = Course.objects.all().order_by("name")
        branch = self.request.query_params.get("branch")
        if branch:
            # courses tied to this branch OR global (branch is null)
            qs = qs.filter(Q(branch_id=branch) | Q(branch__isnull=True))
        return qs


class PublicBatches(AllowAnyList):
    serializer_class = BatchSerializer

    def get_queryset(self):
        qs = Batch.objects.select_related("branch", "course").order_by("name")
        branch = self.request.query_params.get("branch")
        course = self.request.query_params.get("course")
        if branch:
            qs = qs.filter(branch_id=branch)
        if course:
            qs = qs.filter(course_id=course)
        return qs


class PublicFaculties(AllowAnyList):
    """Return faculties mapped to a batch. Requires ?batch=<id> (or ?batch_id=<id>)."""
    serializer_class = FacultySerializer

    def get_queryset(self):
        qs = Faculty.objects.select_related("batch", "branch").order_by("name")
        batch = self.request.query_params.get("batch") or self.request.query_params.get("batch_id")
        if batch:
            qs = qs.filter(batch_id=batch)
        else:
            # If no batch provided, return empty (prevents listing all faculties)
            qs = qs.none()
        return qs
