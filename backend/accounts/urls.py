from django.urls import path
from . import views

urlpatterns = [
    path('login_view/',views.login_view, name='login_view'),
    path('register_view/',views.register_view, name='register_view'),
    path('logout_view/', views.logout_view, name='logout_view'),
    path('admin_users_view/', views.admin_users_view, name='admin_users_view'),
    path('approve_user_view/<int:user_id>/', views.approve_user_view, name='approve_user_view'),
    path('employee_manager_list_view/', views.employee_manager_list_view, name='employee_manager_list_view'),
    path('my_profile_view/', views.my_profile_view, name='my_profile_view'),
]