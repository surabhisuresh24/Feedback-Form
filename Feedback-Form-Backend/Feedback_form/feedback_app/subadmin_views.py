# feedback_app/subadmin_views.py
from io import BytesIO
from collections import defaultdict

from django.http import HttpResponse
from rest_framework import serializers, viewsets, permissions, filters, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.parsers import MultiPartParser, FormParser
from openpyxl import load_workbook, Workbook

from .models import Branch, Course, Batch, Faculty


# ---------------- Permissions ----------------
class IsStaff(permissions.BasePermission):
    """Allow only authenticated staff (is_staff=True)."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


# ---------------- Serializers ----------------
class BranchSer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = "__all__"


class CourseSer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = "__all__"

    def validate(self, attrs):
        if "name" in attrs and attrs["name"] is not None:
            attrs["name"] = attrs["name"].strip()
        return attrs


class BatchSer(serializers.ModelSerializer):
    class Meta:
        model = Batch
        fields = "__all__"


class FacultySer(serializers.ModelSerializer):
    class Meta:
        model = Faculty
        fields = "__all__"


# ---------------- CRUD ViewSets (JWT + staff) ----------------
class BranchVS(viewsets.ModelViewSet):
    queryset = Branch.objects.all().order_by("name")
    serializer_class = BranchSer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsStaff]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name"]
    ordering_fields = ["id", "name"]
    ordering = ["name"]


class CourseVS(viewsets.ModelViewSet):
    # Course creation requires only "name" (branch optional/null = global)
    queryset = Course.objects.all().order_by("name")
    serializer_class = CourseSer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsStaff]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "branch__name"]
    ordering_fields = ["id", "name", "branch__name"]
    ordering = ["name"]


class BatchVS(viewsets.ModelViewSet):
    queryset = Batch.objects.select_related("branch", "course").all().order_by("-id")
    serializer_class = BatchSer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsStaff]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    # Do NOT include "year" here because some schemas don't have it.
    search_fields = ["name", "branch__name", "course__name"]
    ordering_fields = ["id", "name", "branch__name", "course__name"]
    ordering = ["-id"]


class FacultyVS(viewsets.ModelViewSet):
    queryset = Faculty.objects.select_related("batch", "branch").all().order_by("name")
    serializer_class = FacultySer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsStaff]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "batch__name", "branch__name"]
    ordering_fields = ["id", "name", "batch__name", "branch__name"]
    ordering = ["name"]


# ---------------- Bulk Upload (POST) ----------------
class BulkUploadView(APIView):
    """
    POST /api/subadmin/bulk-upload/ : upload .xlsx with sheets:
      - Branches: name
      - Courses:  name  (optional second column 'branch_name' is also supported)
      - Batches:  name, branch_name, course_name, year (year is optional and used only if Batch has a 'year' field)
      - Faculty:  name, batch_name  (optional third column 'branch_name' to disambiguate)

    Duplicates are rejected (skipped) with reasons.
    """
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsStaff]
    parser_classes = [MultiPartParser, FormParser]  # accept FormData

    def post(self, request):
        f = request.FILES.get("file")
        if not f:
            return Response({"detail": "file is required (xlsx)"}, status=400)
        try:
            wb = load_workbook(filename=f, read_only=True, data_only=True)
        except Exception:
            return Response({"detail": "Invalid .xlsx"}, status=400)

        # Detect if Batch has a 'year' field (schema-agnostic)
        has_year_field = any(getattr(field, "name", None) == "year" for field in Batch._meta.get_fields())

        summary = {
            "branches": {"created": 0, "rejected": []},
            "courses":  {"created": 0, "rejected": []},
            "batches":  {"created": 0, "rejected": []},
            "faculty":  {"created": 0, "rejected": []},
        }

        def cell(v):
            if v is None:
                return ""
            return str(v).strip()

        # ---- Branches (name only) ----
        branches_by_name = {b.name.strip().lower(): b for b in Branch.objects.all()}

        ws = wb["Branches"] if "Branches" in wb.sheetnames else None
        if ws:
            for i, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                name = cell(row[0])
                if not name:
                    summary["branches"]["rejected"].append({"row": i, "reason": "name required"})
                    continue
                key = name.lower()
                if key in branches_by_name:
                    summary["branches"]["rejected"].append({"row": i, "reason": "duplicate (exists)"})
                    continue
                obj = Branch.objects.create(name=name)
                branches_by_name[key] = obj
                summary["branches"]["created"] += 1

        # ---- Courses (name, optional branch_name) ----
        courses_by_name = defaultdict(list)
        for c in Course.objects.all():
            courses_by_name[c.name.strip().lower()].append(c)

        ws = wb["Courses"] if "Courses" in wb.sheetnames else None
        if ws:
            for i, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                name = cell(row[0])
                branch_name = cell(row[1]).lower() if len(row) > 1 else ""
                if not name:
                    summary["courses"]["rejected"].append({"row": i, "reason": "name required"})
                    continue

                branch = None
                if branch_name:
                    branch = branches_by_name.get(branch_name)
                    if not branch:
                        summary["courses"]["rejected"].append({"row": i, "reason": f"branch_name '{branch_name}' not found"})
                        continue

                nkey = name.lower()
                # reject if same (name, branch) already exists (including global==None)
                if any(((branch and c.branch_id == branch.id) or (not branch and c.branch_id is None))
                       for c in courses_by_name.get(nkey, [])):
                    summary["courses"]["rejected"].append(
                        {"row": i, "reason": "duplicate (same name already exists for this branch/global)"}
                    )
                    continue

                obj = Course.objects.create(name=name, branch=branch)
                courses_by_name[nkey].append(obj)
                summary["courses"]["created"] += 1

        # ---- Batches (name, branch_name, course_name, year optional) ----
        if has_year_field:
            batches_index = set(
                (b.name.strip().lower(), str(getattr(b, "year") or ""), b.branch_id, b.course_id)
                for b in Batch.objects.select_related("branch", "course").all()
            )
        else:
            batches_index = set(
                (b.name.strip().lower(), b.branch_id, b.course_id)
                for b in Batch.objects.select_related("branch", "course").all()
            )

        ws = wb["Batches"] if "Batches" in wb.sheetnames else None
        if ws:
            for i, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                name = cell(row[0])
                branch_name = cell(row[1]).lower()
                course_name = cell(row[2]).lower()
                year_val = cell(row[3]) if (has_year_field and len(row) > 3) else ""

                if not name or not branch_name or not course_name:
                    summary["batches"]["rejected"].append({"row": i, "reason": "name, branch_name, course_name required"})
                    continue

                branch = branches_by_name.get(branch_name)
                if not branch:
                    summary["batches"]["rejected"].append({"row": i, "reason": f"branch_name '{branch_name}' not found"})
                    continue

                candidates = [c for c in courses_by_name.get(course_name, [])
                              if c.branch_id is None or c.branch_id == branch.id]
                if not candidates:
                    summary["batches"]["rejected"].append({"row": i, "reason": f"course_name '{course_name}' not found for branch/global"})
                    continue
                if len(candidates) > 1:
                    summary["batches"]["rejected"].append({"row": i, "reason": f"course_name '{course_name}' is ambiguous for this branch"})
                    continue
                course = candidates[0]

                yr = None
                if has_year_field and year_val:
                    try:
                        yr = int(year_val)
                    except ValueError:
                        summary["batches"]["rejected"].append({"row": i, "reason": "year must be integer"})
                        continue

                name_key = name.strip().lower()
                if has_year_field:
                    idx = (name_key, str(yr or ""), branch.id, course.id)
                else:
                    idx = (name_key, branch.id, course.id)

                if idx in batches_index:
                    summary["batches"]["rejected"].append({"row": i, "reason": "duplicate (exists)"})
                    continue

                batch_kwargs = {"name": name, "branch": branch, "course": course}
                if has_year_field:
                    batch_kwargs["year"] = yr
                Batch.objects.create(**batch_kwargs)

                batches_index.add(idx)
                summary["batches"]["created"] += 1

        # ---- Faculty (name, batch_name [, optional branch_name to disambiguate]) ----
        # Rebuild after potential new batches were created above
        batches_by_name_map = defaultdict(list)
        for b in Batch.objects.select_related("branch").all():
            batches_by_name_map[b.name.strip().lower()].append(b)

        faculty_index = set(
            (f.name.strip().lower(), f.batch_id)
            for f in Faculty.objects.select_related("batch").all()
        )

        ws = wb["Faculty"] if "Faculty" in wb.sheetnames else None
        if ws:
            for i, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                name = cell(row[0])
                batch_name = cell(row[1]).lower()
                # optional 3rd column to disambiguate if multiple batches share the same name across branches
                batch_branch_name = cell(row[2]).lower() if len(row) > 2 else ""

                if not name:
                    summary["faculty"]["rejected"].append({"row": i, "reason": "name required"})
                    continue
                if not batch_name:
                    summary["faculty"]["rejected"].append({"row": i, "reason": "batch_name required"})
                    continue

                options = batches_by_name_map.get(batch_name, [])
                if batch_branch_name:
                    options = [b for b in options if (b.branch and b.branch.name.strip().lower() == batch_branch_name)]

                if not options:
                    if batch_branch_name:
                        reason = f"batch_name '{batch_name}' not found for branch '{batch_branch_name}'"
                    else:
                        reason = f"batch_name '{batch_name}' not found"
                    summary["faculty"]["rejected"].append({"row": i, "reason": reason})
                    continue
                if len(options) > 1:
                    summary["faculty"]["rejected"].append({"row": i, "reason": f"batch_name '{batch_name}' is ambiguous"})
                    continue
                batch = options[0]

                dkey = (name.strip().lower(), batch.id)
                if dkey in faculty_index:
                    summary["faculty"]["rejected"].append({"row": i, "reason": "duplicate by name+batch"})
                    continue

                Faculty.objects.create(name=name, batch=batch)
                faculty_index.add(dkey)
                summary["faculty"]["created"] += 1

        return Response(summary, status=status.HTTP_200_OK)


# ---------------- Template Download (GET) ----------------
class BulkTemplateView(APIView):
    """
    GET /api/subadmin/bulk-upload/template/ : returns .xlsx template
    """
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsStaff]

    def get(self, request):
        wb = Workbook()

        ws1 = wb.active
        ws1.title = "Branches"
        ws1.append(["name"])  # only name

        ws2 = wb.create_sheet("Courses")
        ws2.append(["name", "branch_name (optional)"])  # optional branch scope

        ws3 = wb.create_sheet("Batches")
        # If your Batch model has no 'year' field, you can ignore the last column in your upload.
        ws3.append(["name", "branch_name", "course_name", "year (optional)"])

        ws4 = wb.create_sheet("Faculty")
        # Optional 3rd column branch_name helps disambiguate if multiple batches share same name
        ws4.append(["name", "batch_name", "branch_name (optional)"])

        bio = BytesIO()
        wb.save(bio)
        bio.seek(0)
        resp = HttpResponse(
            bio.read(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        resp["Content-Disposition"] = 'attachment; filename="bulk_template.xlsx"'
        return resp
