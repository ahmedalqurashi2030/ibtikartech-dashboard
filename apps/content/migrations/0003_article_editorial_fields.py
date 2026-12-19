import django.db.models.deletion
import django.utils.timezone
import wagtail.fields
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("content", "0002_sitesettings_trackingsettings"),
    ]
    operations = [
        migrations.CreateModel(
            name="ArticleIndexPage",
            fields=[
                ("page_ptr", models.OneToOneField(
                    auto_created=True, on_delete=django.db.models.deletion.CASCADE,
                    parent_link=True, primary_key=True, serialize=False, to="wagtailcore.page",
                )),
            ],
            options={"verbose_name": "المقالات", "verbose_name_plural": "المقالات"},
            bases=("wagtailcore.page",),
        ),
        migrations.AlterModelOptions(
            name="articlepage",
            options={"verbose_name": "مقال", "verbose_name_plural": "المقالات"},
        ),
        migrations.AlterField(
            model_name="articlepage", name="excerpt",
            field=models.TextField(blank=True, verbose_name="ملخص المقال"),
        ),
        migrations.AlterField(
            model_name="articlepage", name="published_at",
            field=models.DateTimeField(default=django.utils.timezone.now, verbose_name="تاريخ المقال"),
        ),
        migrations.AlterField(
            model_name="articlepage", name="body",
            field=wagtail.fields.RichTextField(blank=True, verbose_name="المحتوى"),
        ),
        migrations.AddField(model_name="articlepage", name="category", field=models.CharField(choices=(("commerce","التجارة الإلكترونية"),("web","المواقع والمنصات"),("brand","التصميم والهوية"),("growth","التسويق والنمو"),("systems","الأنظمة والأتمتة")), default="commerce", max_length=20, verbose_name="التصنيف")),
        migrations.AddField(model_name="articlepage", name="heading", field=models.CharField(blank=True, max_length=255, verbose_name="عنوان الصفحة")),
        migrations.AddField(model_name="articlepage", name="deck", field=models.TextField(blank=True, verbose_name="المقدمة")),
        migrations.AddField(model_name="articlepage", name="author_name", field=models.CharField(default="فريق ابتكار تك", max_length=120, verbose_name="الكاتب")),
        migrations.AddField(model_name="articlepage", name="reading", field=models.CharField(blank=True, max_length=60, verbose_name="مدة القراءة")),
        migrations.AddField(model_name="articlepage", name="cover_image", field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to="wagtailimages.image", help_text="صورة الغلاف الجديدة؛ تترك فارغة للاحتفاظ بالصورة الأصلية.")),
        migrations.AddField(model_name="articlepage", name="thumbnail_image", field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to="wagtailimages.image", help_text="صورة البطاقة الجديدة؛ تترك فارغة للاحتفاظ بالصورة الأصلية.")),
        migrations.AddField(model_name="articlepage", name="legacy_key", field=models.CharField(blank=True, editable=False, max_length=100)),
        migrations.AddField(model_name="articlepage", name="legacy_cover", field=models.CharField(blank=True, editable=False, max_length=255)),
        migrations.AddField(model_name="articlepage", name="legacy_thumb", field=models.CharField(blank=True, editable=False, max_length=255)),
        migrations.AddField(model_name="articlepage", name="legacy_date_label", field=models.CharField(blank=True, editable=False, max_length=100)),
        migrations.AddField(model_name="articlepage", name="legacy_width", field=models.PositiveIntegerField(default=720, editable=False)),
        migrations.AddField(model_name="articlepage", name="legacy_height", field=models.PositiveIntegerField(default=540, editable=False)),
        migrations.AddField(model_name="articlepage", name="legacy_related", field=models.JSONField(blank=True, default=list, editable=False)),
        migrations.AddField(model_name="articlepage", name="legacy_html", field=models.TextField(blank=True, verbose_name="المحتوى الأصلي المنسق (HTML)", help_text="للمقالات المستوردة فقط. يحافظ على الجداول والتنسيق الحالي. يمكن تعديل HTML هنا أو كتابة محتوى جديد في المحرر أعلاه.")),
        migrations.AddField(model_name="articlepage", name="legacy_toc", field=models.TextField(blank=True, verbose_name="فهرس المحتوى الأصلي (HTML)")),
    ]
