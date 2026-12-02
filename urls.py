from django.urls import path
from store import views
urlpatterns=[path('',views.index,name='store-home'),path('api/<str:action>/',views.api,name='store-api')]
