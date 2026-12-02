# Account and order data lifecycle

The current Order model uses a cascading foreign key to the account. Deleting an account through Django therefore deletes its associated orders; orders belonging to other accounts remain unaffected. This behavior is covered by an automated test, not a complete customer deletion workflow.

Before production use, establish the required accounting and order retention policy, decide which information must be retained or anonymized, document access controls, and test the chosen deletion process with synthetic records. Do not expose account deletion publicly until authorization, confirmation, and retention rules are implemented.
