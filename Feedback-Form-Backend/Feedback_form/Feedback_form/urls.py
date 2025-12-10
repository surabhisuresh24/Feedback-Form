# Feedback_form/urls.py
from django.contrib import admin
from django.urls import path, include
from django.views.generic import RedirectView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    # Django admin
    path("admin/", admin.site.urls),

    # App API (includes /api/feedback, /api/public/branches|courses|batches|faculties, etc.)
    path("api/", include("feedback_app.urls")),

    # JWT auth endpoints for sub-admin app
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    # Optional: during development, forward the root to your Vite dev server
    path("", RedirectView.as_view(url="http://127.0.0.1:5173", permanent=False)),
]
