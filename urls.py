from django.urls import path
from store import views, esewa
urlpatterns=[path('payments/esewa/<uuid:payment_id>/start/', esewa.start, name='esewa-start'),path('payments/esewa/<uuid:payment_id>/', esewa.result, name='esewa-result'),path('',views.index,name='store-home'),path('api/<str:action>/',views.api,name='store-api')]
