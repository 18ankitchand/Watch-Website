from django.db import migrations,models
from django.conf import settings
import django.db.models.deletion
class Migration(migrations.Migration):
    initial=True
    dependencies=[migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations=[migrations.CreateModel(name='Order',fields=[('id',models.BigAutoField(primary_key=True,serialize=False)),('customer_name',models.CharField(max_length=150)),('email',models.EmailField(max_length=254)),('phone',models.CharField(blank=True,max_length=40)),('address',models.TextField()),('lines',models.JSONField()),('total',models.DecimalField(max_digits=12,decimal_places=2)),('created_at',models.DateTimeField(auto_now_add=True)),('status',models.CharField(default='new',max_length=20)),('user',models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,to=settings.AUTH_USER_MODEL))])]
