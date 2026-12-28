from django.db import models
from django.contrib.auth.models import User

# Create your models here.



class UserProfile(models.Model):

    ROLE_CHOICES = (
        ('manager', 'Manager'),
        ('employee', 'Employee'),
        ('admin', 'Admin'),
    )

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='userprofile'
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES
    )

    is_approved = models.BooleanField(default=False)

    profile_image = models.ImageField(
        upload_to='profile_pictures/',
        blank=True,
        null=True
    )

    phone = models.CharField(max_length=15, blank=True)

    department = models.CharField(max_length=100, blank=True)

    designation = models.CharField(max_length=100, blank=True)

    bio = models.TextField(blank=True)

    joining_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} - {self.role}"