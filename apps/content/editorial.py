"""Wagtail's editorial fields for the existing public knowledge section."""

from django.db import models
from django.urls import reverse
from django.utils import timezone
from wagtail.admin.forms import WagtailAdminModelForm
from wagtail.admin.panels import FieldPanel, MultiFieldPanel
from wagtail.fields import RichTextField
from wagtail.models import DraftStateMixin, PreviewableMixin, RevisionMixin

ARTICLE_CATEGORIES = (
    ("commerce", "التجارة الإلكترونية"),
    ("web", "المواقع والمنصات"),
    ("brand", "التصميم والهوية"),
    ("growth", "التسويق والنمو"),
    ("systems", "الأنظمة والأتمتة"),
)
ARTICLE_FEATURES = ["h2", "h3", "bold", "italic", "ol", "ul", "link", "hr"]


class EditorialArticleForm(WagtailAdminModelForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk and "slug" in self.fields:
            self.fields["slug"].disabled = True
            self.fields["slug"].help_text = "يثبت رابط المقال بعد إنشائه حتى لا تتعطل روابط الزوار."


class EditorialArticle(DraftStateMixin, RevisionMixin, PreviewableMixin, models.Model):
    title = models.CharField("عنوان المقال", max_length=200)
    slug = models.SlugField("معرّف الرابط", max_length=120, unique=True)
    heading = models.CharField("العنوان الظاهر داخل المقال", max_length=220, blank=True)
    category = models.CharField("التصنيف", max_length=20, choices=ARTICLE_CATEGORIES)
    excerpt = models.TextField("ملخص بطاقة المقال", max_length=420)
    deck = models.TextField("المقدمة", blank=True)
    reading = models.CharField("مدة القراءة", max_length=60, blank=True)
    author = models.CharField("اسم الكاتب", max_length=120, default="فريق ابتكار تك")
    date = models.DateField("تاريخ المقال", default=timezone.localdate)
    body = RichTextField("محتوى المقال", features=ARTICLE_FEATURES)
    seo_title = models.CharField("عنوان محركات البحث", max_length=225, blank=True)
    seo_description = models.CharField("وصف محركات البحث", max_length=320, blank=True)
    cover_image = models.ForeignKey(
        "wagtailimages.Image",
        verbose_name="صورة الغلاف",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    thumbnail_image = models.ForeignKey(
        "wagtailimages.Image",
        verbose_name="صورة البطاقة",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )

    # Import-only data preserves the original rich layout and anchor links until the body is edited.
    seed_html = models.TextField(blank=True, editable=False)
    seed_rich_text = models.TextField(blank=True, editable=False)
    seed_toc = models.JSONField(default=list, editable=False)
    seed_cover = models.CharField(max_length=255, blank=True, editable=False)
    seed_thumbnail = models.CharField(max_length=255, blank=True, editable=False)
    seed_width = models.PositiveIntegerField(default=720, editable=False)
    seed_height = models.PositiveIntegerField(default=540, editable=False)
    seed_date_label = models.CharField(max_length=75, blank=True, editable=False)
    seed_date = models.DateField(null=True, editable=False)
    seed_order = models.PositiveSmallIntegerField(null=True, editable=False)
    seed_related = models.JSONField(default=list, editable=False)

    base_form_class = EditorialArticleForm

    panels = [
        FieldPanel("title"),
        FieldPanel("slug"),
        FieldPanel("heading"),
        FieldPanel("category"),
        FieldPanel("excerpt"),
        FieldPanel("deck"),
        FieldPanel("body"),
        MultiFieldPanel(
            [
                FieldPanel("cover_image"),
                FieldPanel("thumbnail_image"),
                FieldPanel("author"),
                FieldPanel("date"),
                FieldPanel("reading"),
            ],
            heading="الصور وبيانات النشر",
        ),
        MultiFieldPanel(
            [
                FieldPanel("seo_title"),
                FieldPanel("seo_description"),
            ],
            heading="الظهور في محركات البحث",
        ),
    ]

    class Meta:
        verbose_name = "مقال"
        verbose_name_plural = "مقالات الموقع"
        ordering = (models.F("seed_order").asc(nulls_first=True), "-date", "-pk")

    def __str__(self):
        return self.title

    def get_absolute_url(self):
        return reverse("public_preview:article", kwargs={"slug": self.slug})

    def get_preview_template(self, request, mode_name):
        return "public_preview/lavender/families/article_detail.html"

    def get_preview_context(self, request, mode_name):
        from apps.public_preview.editorial import article_detail_context

        return {
            **super().get_preview_context(request, mode_name),
            **article_detail_context(self),
            "page_key": f"article-{self.slug}",
            "editorial_preview": True,
        }
