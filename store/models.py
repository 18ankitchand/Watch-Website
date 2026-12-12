import uuid
from django.db import models
from django.conf import settings
class Order(models.Model):
    user=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE)
    customer_name=models.CharField(max_length=150)
    email=models.EmailField()
    phone=models.CharField(max_length=40,blank=True)
    address=models.TextField()
    lines=models.JSONField()
    total=models.DecimalField(max_digits=12,decimal_places=2)
    created_at=models.DateTimeField(auto_now_add=True)
    status=models.CharField(max_length=20,default='new')

class SandboxPayment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.OneToOneField(Order, on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, default='pending')
    reference = models.CharField(max_length=100, blank=True)
