# feedback_app/migrations/0010_merge_and_fix.py
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [
        ("feedback_app", "0009_alter_feedbackresponse_batch_and_more"),
        ("feedback_app", "0009_make_feedbackresponse_fks_nullable"),
    ]

    operations = [
        migrations.AlterField(
            model_name="feedbackresponse",
            name="branch",
            field=models.ForeignKey(
                to="feedback_app.branch",
                on_delete=django.db.models.deletion.SET_NULL,
                null=True,
                blank=True,
                related_name="feedback_responses",
            ),
        ),
        migrations.AlterField(
            model_name="feedbackresponse",
            name="course",
            field=models.ForeignKey(
                to="feedback_app.course",
                on_delete=django.db.models.deletion.SET_NULL,
                null=True,
                blank=True,
                related_name="feedback_responses",
            ),
        ),
        migrations.AlterField(
            model_name="feedbackresponse",
            name="batch",
            field=models.ForeignKey(
                to="feedback_app.batch",
                on_delete=django.db.models.deletion.SET_NULL,
                null=True,
                blank=True,
                related_name="feedback_responses",
            ),
        ),
    ]
