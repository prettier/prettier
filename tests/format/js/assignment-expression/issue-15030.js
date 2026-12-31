const { accountId, customerId, subscriptionId } = getAccountSubscriptionDetails({ userId, includeInactiveSubscriptions, includePaymentHistory });

const accountSubscriptionDetails = loadAccountSubscriptionDetailsForCurrentUser({
  includeExpired: true,
});

const activeSubscriptionDetails = loadAccountSubscriptionDetailsForCurrentUser({ includeExpired: false });

const subscription = getAccountSubscriptionDetailsForCustomersWithExpiredPaymentMethodsAndInvoices({ userId });
