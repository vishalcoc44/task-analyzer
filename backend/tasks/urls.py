from django.urls import path
from . import views

urlpatterns = [
    path('analyze/', views.analyze_tasks, name='analyze_tasks'),
    path('suggest/', views.suggest_tasks, name='suggest_tasks'),
    path('create/', views.create_task, name='create_task'),
    path('<int:task_id>/update/', views.update_task, name='update_task'),
    path('', views.list_tasks, name='list_tasks'),
]
