# Production security checklist

Before deployment, configure a unique secret key through the environment, disable DEBUG, restrict allowed hosts and trusted CSRF origins, enable HTTPS and secure cookies, and verify server-side authentication and order ownership. Add login rate limiting and avoid storing card details. Keep customer data out of Git and logs. Use a real payment provider only after sandbox verification. These are requirements, not claims of implementation.
