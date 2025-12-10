# feedback_app/migrations/0011_fix_feedbackresponse_nullable.py
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [
        ("feedback_app", "0010"),  # ← if the file is 0010.py
        # or: ("feedback_app", "0010_merge_20250926_1231")
    ]

    operations = [
        migrations.AlterField(
            model_name="feedbackresponse",
            name="branch",
            field=models.ForeignKey(
                to="feedback_app.branch",
                on_delete=django.db.models.deletion.SET_NULL,
                null=True, blank=True, related_name="feedback_responses",
            ),
        ),
        migrations.AlterField(
            model_name="feedbackresponse",
            name="course",
            field=models.ForeignKey(
                to="feedback_app.course",
                on_delete=django.db.models.deletion.SET_NULL,
                null=True, blank=True, related_name="feedback_responses",
            ),
        ),
        migrations.AlterField(
            model_name="feedbackresponse",
            name="batch",
            field=models.ForeignKey(
                to="feedback_app.batch",
                on_delete=django.db.models.deletion.SET_NULL,
                null=True, blank=True, related_name="feedback_responses",
            ),
        ),
    ]
