# Deployment readiness

Run migrations against a backed-up database, collect static files, configure environment secrets and HTTPS, and run `python manage.py check --deploy` using production settings. Verify login, catalog browsing and checkout using fictional customer data after deployment. Roll back the deployment if smoke checks fail. Do not publish a live checkout until inventory and payment handling are verified.
