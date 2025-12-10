from rest_framework import serializers, viewsets, permissions
from .models import Branch, Course, Batch, Faculty

# Keep your IsStaff
class IsStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)

# ---------- BRANCH ----------
class BranchSer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = "__all__"

    def validate(self, attrs):
        name = (attrs.get("name") or "").strip()
        code = (attrs.get("code") or "").strip()
        qs = Branch.objects.all()
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)

        if name and qs.filter(name__iexact=name).exists():
            raise serializers.ValidationError({"name": "Branch name already exists."})
        if code and qs.filter(code__iexact=code).exists():
            raise serializers.ValidationError({"code": "Branch code already exists."})
        attrs["name"] = name
        attrs["code"] = code or None
        return attrs

# ---------- COURSE ----------
class CourseSer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = "__all__"

    def validate(self, attrs):
        name = (attrs.get("name") or "").strip()
        code = (attrs.get("code") or "").strip()
        branch = attrs.get("branch") or getattr(self.instance, "branch", None)

        qs = Course.objects.all()
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)

        if branch and name and qs.filter(branch=branch, name__iexact=name).exists():
            raise serializers.ValidationError({"name": "Course name already exists in this branch."})
        if branch and code and qs.filter(branch=branch, code__iexact=code).exists():
            raise serializers.ValidationError({"code": "Course code already exists in this branch."})

        attrs["name"] = name
        attrs["code"] = code or None
        return attrs

# ---------- BATCH ----------
class BatchSer(serializers.ModelSerializer):
    class Meta:
        model = Batch
        fields = "__all__"

    def validate(self, attrs):
        name = (attrs.get("name") or "").strip()
        branch = attrs.get("branch") or getattr(self.instance, "branch", None)
        course = attrs.get("course") or getattr(self.instance, "course", None)

        qs = Batch.objects.all()
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)

        # Treat name as unique per (branch, course)
        if branch and course and name and qs.filter(
            branch=branch, course=course, name__iexact=name
        ).exists():
            raise serializers.ValidationError({"name": "Batch name already exists for this course."})

        attrs["name"] = name
        return attrs

# ---------- FACULTY ----------
class FacultySer(serializers.ModelSerializer):
    class Meta:
        model = Faculty
        fields = "__all__"

    def validate(self, attrs):
        name = (attrs.get("name") or "").strip()
        branch = attrs.get("branch") or getattr(self.instance, "branch", None)

        qs = Faculty.objects.all()
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)

        # Unique name per branch (adjust if you want global uniqueness)
        if branch and name and qs.filter(branch=branch, name__iexact=name).exists():
            raise serializers.ValidationError({"name": "Faculty name already exists in this branch."})

        attrs["name"] = name
        return attrs

# ---------- VIEWSETS (unchanged, shown for completeness) ----------
class BranchVS(viewsets.ModelViewSet):
    queryset = Branch.objects.all().order_by("name")
    serializer_class = BranchSer
    permission_classes = [IsStaff]

class CourseVS(viewsets.ModelViewSet):
    queryset = Course.objects.select_related("branch").all().order_by("name")
    serializer_class = CourseSer
    permission_classes = [IsStaff]

class BatchVS(viewsets.ModelViewSet):
    queryset = Batch.objects.select_related("branch", "course").all().order_by("-id")
    serializer_class = BatchSer
    permission_classes = [IsStaff]

class FacultyVS(viewsets.ModelViewSet):
    queryset = Faculty.objects.select_related("branch").prefetch_related("courses").all().order_by("name")
    serializer_class = FacultySer
    permission_classes = [IsStaff]
