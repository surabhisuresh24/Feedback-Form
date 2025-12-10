from django.db import models


class Branch(models.Model):
    name = models.CharField(max_length=200, unique=True)

    def __str__(self):
        return self.name


class Course(models.Model):
    name = models.CharField(max_length=200)
    # Optional “global” course if branch is null
    branch = models.ForeignKey(
        Branch,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="courses",
    )

    def __str__(self):
        return self.name


class Batch(models.Model):
    name = models.CharField(max_length=200)
    branch = models.ForeignKey(
        Branch,
        on_delete=models.PROTECT,
        related_name="batches",
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        related_name="batches",
    )

    def __str__(self):
        return self.name


class Faculty(models.Model):
    name = models.CharField(max_length=200)
    batch = models.ForeignKey(
        Batch,
        on_delete=models.PROTECT,
        related_name="faculties",
    )

    def __str__(self):
        return self.name


# (Legacy) minimal capture if you still use it somewhere
class Feedback(models.Model):
    name = models.CharField(max_length=200)
    contact = models.CharField(max_length=50)
    email = models.EmailField()
    created_at = models.DateTimeField(auto_now_add=True)

    # recently added
    faculty = models.ForeignKey(
        Faculty,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="feedbacks",
    )

    def __str__(self):
        return f"{self.name} - {self.email}"


class FeedbackResponse(models.Model):
    # Step 1 (public)
    name = models.CharField(max_length=200)
    contact = models.CharField(max_length=50)
    email = models.EmailField()

    # Step 2+ (can be filled later) — make these OPTIONAL
    branch = models.ForeignKey(
        Branch,
        on_delete=models.PROTECT,
        related_name="feedback_responses",
        null=True,
        blank=True,
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        related_name="feedback_responses",
        null=True,
        blank=True,
    )
    batch = models.ForeignKey(
        Batch,
        on_delete=models.PROTECT,
        related_name="feedback_responses",
        null=True,
        blank=True,
    )

    # faculty ratings keyed by faculty_id -> rating int
    faculty_ratings = models.JSONField(default=dict, blank=True)
    faculty_remarks = models.TextField(null=True, blank=True)

    coordinator_rating = models.IntegerField(null=True, blank=True)
    coordinator_remarks = models.TextField(null=True, blank=True)

    mentor_rating = models.IntegerField(null=True, blank=True)
    mentor_remarks = models.TextField(null=True, blank=True)

    study_materials_rating = models.IntegerField(null=True, blank=True)
    campus_facilities_rating = models.IntegerField(null=True, blank=True)
    overall_service_rating = models.IntegerField(null=True, blank=True)

    best_experience = models.TextField(null=True, blank=True)
    improvements = models.TextField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.name} - {self.email} ({self.created_at:%Y-%m-%d})"

# feedback_app/admin.py
from django.contrib import admin
from . import models as m

# NEW: custom filter for Batch on FeedbackResponse
class FeedbackResponseBatchFilter(admin.SimpleListFilter):
    title = "batch"
    parameter_name = "batch"

    def lookups(self, request, model_admin):
        # Only show batches that actually appear in FeedbackResponse
        batches = (
            m.Batch.objects
            .filter(feedbackresponse__isnull=False)
            .distinct()
            .select_related("branch", "course")
            .order_by("branch__name", "course__name", "name")
        )
        options = [
            (str(b.id), f"{b.branch.name if b.branch else '-'} / "
                        f"{b.course.name if b.course else '-'} / {b.name}")
            for b in batches
        ]
        options.append(("__none__", "No batch (blank)"))
        return options

    def queryset(self, request, queryset):
        val = self.value()
        if val == "__none__":
            return queryset.filter(batch__isnull=True)
        if val:
            return queryset.filter(batch_id=val)
        return queryset
