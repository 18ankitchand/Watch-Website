# Payment integration acceptance criteria

No live payment integration is assumed. Before launch, test success, cancellation, timeout, duplicate callbacks and mismatched amounts using the provider sandbox. Verify payment status on the server before marking an order paid. Keep provider credentials outside source control and never trust client-reported payment success.
