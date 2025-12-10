# feedback_app/admin.py
from django.contrib import admin
from django.http import HttpResponse
from django.utils.html import format_html, format_html_join
from django.utils.safestring import mark_safe
from . import models as m
import openpyxl
from openpyxl.utils import get_column_letter
from openpyxl.styles import numbers


@admin.register(m.Branch)
class BranchAdmin(admin.ModelAdmin):
    list_display = ("id", "name")
    search_fields = ("name",)


@admin.register(m.Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "branch")
    list_filter = ("branch",)
    search_fields = ("name", "branch__name")


@admin.register(m.Batch)
class BatchAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "branch", "course")
    list_filter = ("branch", "course")
    search_fields = ("name", "branch__name", "course__name")


@admin.register(m.Faculty)
class FacultyAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "batch", "get_branch")
    list_filter = ("batch", "batch__branch")
    search_fields = ("name", "batch__name", "batch__branch__name")

    def get_branch(self, obj):
        return obj.batch.branch
    get_branch.short_description = "Branch"
    get_branch.admin_order_field = "batch__branch"


@admin.register(m.Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "email", "contact", "faculty", "created_at")
    list_filter = ("faculty", "created_at")
    search_fields = ("name", "email", "contact")


class FeedbackResponseBatchFilter(admin.SimpleListFilter):
    title = "batch"
    parameter_name = "batch"

    def lookups(self, request, model_admin):
        batches = (
            m.Batch.objects
            .filter(feedback_responses__isnull=False)
            .distinct()
            .select_related("branch", "course")
            .order_by("branch__name", "course__name", "name")
        )
        opts = [
            (str(b.id), f"{b.branch.name if b.branch else '-'} / "
                        f"{b.course.name if b.course else '-'} / {b.name}")
            for b in batches
        ]
        opts.append(("__none__", "No batch (blank)"))
        return opts

    def queryset(self, request, queryset):
        v = self.value()
        if v == "__none__":
            return queryset.filter(batch__isnull=True)
        if v:
            return queryset.filter(batch_id=v)
        return queryset


@admin.register(m.FeedbackResponse)
class FeedbackResponseAdmin(admin.ModelAdmin):
    list_display = (
        "id", "created_at", "name", "email", "branch", "course", "batch",
        "overall_service_rating",
    )
    list_filter = ("branch", "course", FeedbackResponseBatchFilter, "created_at")
    search_fields = ("name", "email", "contact")
    date_hierarchy = "created_at"
    ordering = ("-created_at",)

    actions = ["export_selected_feedback_to_xlsx"]
    actions_on_top = True
    actions_on_bottom = True

    # ---------- Pretty admin view ----------
    def faculty_ratings_grid(self, obj):
        data = obj.faculty_ratings or {}
        if not isinstance(data, dict) or not data:
            return "-"

        ids = []
        for k in data.keys():
            try:
                ids.append(int(k))
            except Exception:
                pass
        name_map = {f.id: f.name for f in m.Faculty.objects.filter(id__in=ids)}

        cells = []
        for fid_str, score in data.items():
            try:
                fid = int(fid_str)
            except Exception:
                fid = fid_str
            name = name_map.get(fid, f"#{fid_str}")
            cells.append((f"<strong>{name}</strong> : {score}",))

        html_cells = format_html_join("", "<div class='frg-cell'>{}</div>", cells)
        return format_html(
            """
            <style>
              .frg {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
                gap: 6px;
              }
              .frg .frg-cell {
                padding: 6px 8px;
                border: 1px solid #d9d9d9;
                border-radius: 6px;
                background: #fff;
              }
            </style>
            <div class="frg">{}</div>
            """,
            mark_safe(html_cells),
        )
    faculty_ratings_grid.short_description = "Faculty ratings (by faculty)"

    readonly_fields = (
        "created_at",
        "name", "contact", "email",
        "branch", "course", "batch",
        "faculty_ratings_grid",
        "faculty_remarks",
        "coordinator_rating", "coordinator_remarks",
        "mentor_rating", "mentor_remarks",
        "study_materials_rating", "campus_facilities_rating",
        "overall_service_rating",
        "best_experience", "improvements",
    )

    fieldsets = (
        ("Student", {"fields": ("name", "contact", "email", "created_at")}),
        ("Class Context", {"fields": ("branch", "course", "batch")}),
        ("Faculty", {"fields": ("faculty_ratings_grid", "faculty_remarks")}),
        ("Coordinator / Mentor", {"fields": (
            "coordinator_rating", "coordinator_remarks",
            "mentor_rating", "mentor_remarks",
        )}),
        ("Facilities & Overall", {"fields": (
            "study_materials_rating", "campus_facilities_rating",
            "overall_service_rating",
        )}),
        ("Narrative", {"fields": ("best_experience", "improvements")}),
    )

    def has_add_permission(self, request):
        return False

    # ---------- Excel export: faculty ratings spread across columns ----------
    def export_selected_feedback_to_xlsx(self, request, queryset):
        """
        Export FeedbackResponses to .xlsx.
        Each FeedbackResponse is one row.
        Faculty ratings spread across columns:
        Faculty1 (Name : Rating), Faculty2 (Name : Rating), ...
        """
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Feedback"

        # First, collect all faculty ratings counts to know max
        rows = list(queryset.select_related("branch", "course", "batch"))
        max_faculty = 0
        all_pairs = []

        for obj in rows:
            fr = obj.faculty_ratings or {}
            pairs = []
            if isinstance(fr, dict) and fr:
                ids = []
                for k in fr.keys():
                    try:
                        ids.append(int(k))
                    except Exception:
                        pass
                name_map = {f.id: f.name for f in m.Faculty.objects.filter(id__in=ids)}
                for k, v in fr.items():
                    try:
                        fid = int(k)
                    except Exception:
                        fid = k
                    name = name_map.get(fid, f"#{k}")
                    pairs.append(f"{name} : {v}")
            all_pairs.append(pairs)
            max_faculty = max(max_faculty, len(pairs))

        base_headers = [
            "ID",
            "Created At",
            "Student Name",
            "Contact",
            "Email",
            "Branch",
            "Course",
            "Batch",
            "Faculty Remarks",
            "Coordinator Rating",
            "Coordinator Remarks",
            "Mentor Rating",
            "Mentor Remarks",
            "Study Materials Rating",
            "Campus Facilities Rating",
            "Overall Service Rating",
            "Best Experience",
            "Improvements",
        ]

        faculty_headers = [f"Faculty {i+1} (Name : Rating)" for i in range(max_faculty)]
        ws.append(base_headers + faculty_headers)

        for obj, pairs in zip(rows, all_pairs):
            created_naive = None
            if obj.created_at:
                try:
                    created_naive = obj.created_at.replace(tzinfo=None)
                except Exception:
                    created_naive = obj.created_at.isoformat()

            base_values = [
                obj.id,
                created_naive,
                obj.name,
                obj.contact,
                obj.email,
                getattr(obj.branch, "name", None),
                getattr(obj.course, "name", None),
                getattr(obj.batch, "name", None),
                obj.faculty_remarks or "",
                obj.coordinator_rating,
                obj.coordinator_remarks or "",
                obj.mentor_rating,
                obj.mentor_remarks or "",
                obj.study_materials_rating,
                obj.campus_facilities_rating,
                obj.overall_service_rating,
                obj.best_experience or "",
                obj.improvements or "",
            ]

            padded_pairs = pairs + [""] * (max_faculty - len(pairs))
            ws.append(base_values + padded_pairs)

        # Adjust column widths
        for col_idx, title in enumerate(base_headers + faculty_headers, start=1):
            ws.column_dimensions[get_column_letter(col_idx)].width = max(18, len(str(title)) + 2)

        # Format date column
        for row in ws.iter_rows(min_row=2, min_col=2, max_col=2):
            cell = row[0]
            if not isinstance(cell.value, str):
                cell.number_format = numbers.FORMAT_DATE_DATETIME

        resp = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        resp["Content-Disposition"] = 'attachment; filename="feedback_responses.xlsx"'
        wb.save(resp)
        return resp

    export_selected_feedback_to_xlsx.short_description = "Export to Excel (faculty across columns)"
