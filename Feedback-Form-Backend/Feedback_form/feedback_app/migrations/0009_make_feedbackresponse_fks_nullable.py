# feedback_app/migrations/0009_make_feedbackresponse_fks_nullable.py
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("feedback_app", "0008_feedback_faculty_feedbackresponse"),
    ]

    operations = [
        migrations.AlterField(
            model_name="feedbackresponse",
            name="branch",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="feedback_responses",
                to="feedback_app.branch",
                null=True,
                blank=True,
            ),
        ),
        migrations.AlterField(
            model_name="feedbackresponse",
            name="course",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="feedback_responses",
                to="feedback_app.course",
                null=True,
                blank=True,
            ),
        ),
        migrations.AlterField(
            model_name="feedbackresponse",
            name="batch",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="feedback_responses",
                to="feedback_app.batch",
                null=True,
                blank=True,
            ),
        ),
    ]
