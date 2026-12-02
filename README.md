# Tempus — Watch Website

Interactive watch store adapted from the supplied Tempus preview. Django session authentication, SQLite orders, server-calculated order totals, 210 illustrated sample watches, seven categories, CSS 3D rotation, virtual models, and customer dashboard.

## Run locally (macOS)

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Open http://127.0.0.1:8000/ and create an account.

This is a development starter, not a production commerce system. Catalog stock is sample data, not decremented by orders; payment processing, inventory administration, rate limiting, email verification, deployment and PostgreSQL configuration are not included. Bag and saved watches use browser storage. Use sample delivery details during testing. Production requires HTTPS, a secret key, allowed hosts and a production server.

## Verification

After installing dependencies, run `sh scripts/check.sh` to check Django configuration, migration consistency and the automated test suite. The tests use Django's isolated test database. Do not run checkout experiments against real customer accounts.

## Account and checkout validation

New passwords must pass Django's minimum-length, common-password, numeric-password and account-similarity checks. Password requests are limited to 4096 characters. Checkout accepts only integer product IDs and quantities, unique products, and delivery addresses of at most 2000 characters. Account responses are marked non-cacheable.
