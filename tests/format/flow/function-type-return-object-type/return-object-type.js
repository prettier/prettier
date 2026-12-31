function loadUser(id: UserId): Promise<{ name: string, email: string, avatarUrl: string }> {}

function fetchTokens(config: DatabaseConfiguration): Array<{ accessToken: string, refreshToken: string }> {}

function pick(id: UserId): { name: string, email: string } | { avatarUrl: string, locale: string } {}

class UserService {
  loadUser(id: UserId): Promise<{ name: string, email: string, avatarUrl: string }> {}
}
