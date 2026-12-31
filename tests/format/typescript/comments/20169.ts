class Client {
  constructor(
    private port = (
      // Default port
      3000
    ),
    protected readonly retries: number = (
      // Retry limit
      3
    ),
    timeout = (
      // Regular parameter
      5000
    ),
  ) {}
}
