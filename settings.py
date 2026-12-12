import os
import dj_database_url
from pathlib import Path
BASE_DIR=Path(__file__).resolve().parent
DEBUG=os.getenv('DJANGO_DEBUG','1')=='1'
SECRET_KEY=os.getenv('DJANGO_SECRET_KEY','development-only-not-for-production' if DEBUG else '')
if not SECRET_KEY: raise RuntimeError('DJANGO_SECRET_KEY required')
ALLOWED_HOSTS=[host.strip() for host in os.getenv('DJANGO_ALLOWED_HOSTS','localhost,127.0.0.1').split(',') if host.strip()]
ROOT_URLCONF='urls'
INSTALLED_APPS=['django.contrib.auth','django.contrib.contenttypes','django.contrib.sessions','django.contrib.staticfiles','store']
MIDDLEWARE=['django.middleware.security.SecurityMiddleware','django.contrib.sessions.middleware.SessionMiddleware','django.middleware.common.CommonMiddleware','django.middleware.csrf.CsrfViewMiddleware','django.contrib.auth.middleware.AuthenticationMiddleware']
DATABASES={'default':{'ENGINE':'django.db.backends.sqlite3','NAME':BASE_DIR/'db.sqlite3'}}
if os.getenv('DATABASE_URL'):
    DATABASES['default'] = dj_database_url.parse(os.environ['DATABASE_URL'], conn_max_age=0, ssl_require=True)
    DATABASES['default']['DISABLE_SERVER_SIDE_CURSORS'] = True
elif not DEBUG:
    raise RuntimeError('DATABASE_URL required in production')
if os.getenv('VERCEL_URL'):
    ALLOWED_HOSTS.append(os.environ['VERCEL_URL'])
if os.getenv('VERCEL_PROJECT_PRODUCTION_URL'):
    ALLOWED_HOSTS.append(os.environ['VERCEL_PROJECT_PRODUCTION_URL'])
CSRF_TRUSTED_ORIGINS = ['https://' + h for h in ALLOWED_HOSTS if h not in ('localhost','127.0.0.1') and not h.startswith('.')]
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
MIDDLEWARE.insert(1, 'whitenoise.middleware.WhiteNoiseMiddleware')
TEMPLATES=[{'BACKEND':'django.template.backends.django.DjangoTemplates','APP_DIRS':True}]
STATIC_URL='/static/'
STATIC_ROOT=BASE_DIR/'staticfiles'
DEFAULT_AUTO_FIELD='django.db.models.BigAutoField'
USE_TZ=True
SESSION_COOKIE_SECURE=not DEBUG
CSRF_COOKIE_SECURE=not DEBUG
AUTH_PASSWORD_VALIDATORS=[{'NAME':'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},{'NAME':'django.contrib.auth.password_validation.NumericPasswordValidator'},{'NAME':'django.contrib.auth.password_validation.MinimumLengthValidator'},{'NAME':'django.contrib.auth.password_validation.CommonPasswordValidator'}]

WSGI_APPLICATION = 'wsgi.application'
