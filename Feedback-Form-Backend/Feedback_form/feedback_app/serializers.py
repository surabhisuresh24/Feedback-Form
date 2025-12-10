from rest_framework import serializers
from . import models as m


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = m.Branch
        fields = ["id", "name"]


class CourseSerializer(serializers.ModelSerializer):
    branch = serializers.PrimaryKeyRelatedField(
        queryset=m.Branch.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = m.Course
        fields = ["id", "name", "branch"]


class BatchSerializer(serializers.ModelSerializer):
    class Meta:
        model = m.Batch
        fields = ["id", "name", "branch", "course"]


class FacultySerializer(serializers.ModelSerializer):
    class Meta:
        model = m.Faculty
        fields = ["id", "name", "batch"]


# Legacy (optional)
class FeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = m.Feedback
        fields = [
            "id",
            "name",
            "contact",
            "email",
            "faculty",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class FeedbackResponseSerializer(serializers.ModelSerializer):
    # Make the three FKs optional so step-1 can POST without them
    branch = serializers.PrimaryKeyRelatedField(
        queryset=m.Branch.objects.all(), allow_null=True, required=False
    )
    course = serializers.PrimaryKeyRelatedField(
        queryset=m.Course.objects.all(), allow_null=True, required=False
    )
    batch = serializers.PrimaryKeyRelatedField(
        queryset=m.Batch.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = m.FeedbackResponse
        fields = [
            "id",
            "name",
            "contact",
            "email",
            "branch",
            "course",
            "batch",
            "faculty_ratings",
            "faculty_remarks",
            "coordinator_rating",
            "coordinator_remarks",
            "mentor_rating",
            "mentor_remarks",
            "study_materials_rating",
            "campus_facilities_rating",
            "overall_service_rating",
            "best_experience",
            "improvements",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        # you can add any cross-field checks later (e.g., ensure consistency when all 3 are provided)
        return super().validate(attrs)
