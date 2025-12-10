# feedback_app/views.py
from django.http import HttpResponse
from django.db.models import Q
from rest_framework.views import APIView
from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response

from . import models as m
from .serializers import (
    BranchSerializer,
    CourseSerializer,
    BatchSerializer,
    FacultySerializer,
    FeedbackSerializer,
    FeedbackResponseSerializer,
)

# -------- Public read-only --------
class PublicBranches(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        qs = m.Branch.objects.all().order_by("name")
        return Response(BranchSerializer(qs, many=True).data)

class PublicCourses(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        branch_id = request.GET.get("branch")
        qs = m.Course.objects.all().order_by("name")
        if branch_id:
            qs = qs.filter(Q(branch_id=branch_id) | Q(branch__isnull=True))
        return Response(CourseSerializer(qs, many=True).data)

class PublicBatches(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        branch_id = request.GET.get("branch")
        course_id = request.GET.get("course")
        qs = m.Batch.objects.all().order_by("name")
        if branch_id:
            qs = qs.filter(branch_id=branch_id)
        if course_id:
            qs = qs.filter(course_id=course_id)
        return Response(BatchSerializer(qs, many=True).data)

class PublicFaculties(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request, batch_id=None):
        batch_param = batch_id or request.GET.get("batch")
        qs = m.Faculty.objects.all().order_by("name")
        if batch_param:
            qs = qs.filter(batch_id=batch_param)
        return Response(FacultySerializer(qs, many=True).data)

# -------- Legacy mini feedback (optional) --------
class FeedbackViewSet(viewsets.ModelViewSet):
    queryset = m.Feedback.objects.all().order_by("-created_at")
    serializer_class = FeedbackSerializer

# -------- FeedbackResponse (public create/patch; admin others) --------
class FeedbackResponseViewSet(viewsets.ModelViewSet):
    queryset = m.FeedbackResponse.objects.select_related("branch","course","batch").order_by("-created_at")
    serializer_class = FeedbackResponseSerializer

    def get_permissions(self):
        if self.action in ("create", "partial_update"):
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    def get_authenticators(self):
        if getattr(self, "action", None) in ("create", "partial_update"):
            return []
        return super().get_authenticators()

    @action(detail=False, methods=["get"], url_path=r"export\.csv",
            permission_classes=[permissions.IsAdminUser])
    def export_csv(self, request):
        qs = self.filter_queryset(self.get_queryset())

        branch_id = request.GET.get("branch")
        course_id = request.GET.get("course")
        batch_id = request.GET.get("batch")
        date_from = request.GET.get("from")
        date_to = request.GET.get("to")

        if branch_id: qs = qs.filter(branch_id=branch_id)
        if course_id: qs = qs.filter(course_id=course_id)
        if batch_id:  qs = qs.filter(batch_id=batch_id)

        from datetime import datetime, timedelta
        if date_from:
            try:
                qs = qs.filter(created_at__date__gte=datetime.fromisoformat(date_from).date())
            except Exception:
                pass
        if date_to:
            try:
                end = datetime.fromisoformat(date_to).date() + timedelta(days=1)
                qs = qs.filter(created_at__lt=end)
            except Exception:
                pass

        import csv, json
        resp = HttpResponse(content_type="text/csv")
        resp["Content-Disposition"] = 'attachment; filename="feedback_responses.csv"'
        writer = csv.writer(resp)
        writer.writerow([
            "created_at","name","contact","email",
            "branch","course","batch",
            "coordinator_rating","coordinator_remarks",
            "mentor_rating","mentor_remarks",
            "study_materials_rating","campus_facilities_rating","overall_service_rating",
            "best_experience","improvements",
            "faculty_ratings_json","faculty_remarks",
        ])
        for fb in qs:
            writer.writerow([
                fb.created_at.isoformat(timespec="seconds"),
                fb.name, fb.contact, fb.email,
                getattr(fb.branch,"name","") or "",
                getattr(fb.course,"name","") or "",
                getattr(fb.batch,"name","") or "",
                fb.coordinator_rating or "",
                (fb.coordinator_remarks or "").replace("\n"," ").strip(),
                fb.mentor_rating or "",
                (fb.mentor_remarks or "").replace("\n"," ").strip(),
                fb.study_materials_rating or "",
                fb.campus_facilities_rating or "",
                fb.overall_service_rating or "",
                (fb.best_experience or "").replace("\n"," ").strip(),
                (fb.improvements or "").replace("\n"," ").strip(),
                json.dumps(fb.faculty_ratings, ensure_ascii=False),
                (fb.faculty_remarks or "").replace("\n"," ").strip(),
            ])
        return resp

# -------- Sub-admin CRUD (JWT/Session required) --------
class SubadminBranchViewSet(viewsets.ModelViewSet):
    queryset = m.Branch.objects.all().order_by("name")
    serializer_class = BranchSerializer
    permission_classes = [permissions.IsAdminUser]

class SubadminCourseViewSet(viewsets.ModelViewSet):
    queryset = m.Course.objects.select_related("branch").all().order_by("name")
    serializer_class = CourseSerializer
    permission_classes = [permissions.IsAdminUser]

class SubadminBatchViewSet(viewsets.ModelViewSet):
    queryset = m.Batch.objects.select_related("branch","course").all().order_by("name")
    serializer_class = BatchSerializer
    permission_classes = [permissions.IsAdminUser]

class SubadminFacultyViewSet(viewsets.ModelViewSet):
    queryset = m.Faculty.objects.select_related("batch","batch__branch","batch__course").all().order_by("name")
    serializer_class = FacultySerializer
    permission_classes = [permissions.IsAdminUser]

