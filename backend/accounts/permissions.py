
from rest_framework.permissions import BasePermission

class IsManagerOrEmployee(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.user.is_superuser:
            return False

        return hasattr(request.user, "userprofile") and (
            request.user.userprofile.role in ["manager", "employee"]
            and request.user.userprofile.is_approved
        )
