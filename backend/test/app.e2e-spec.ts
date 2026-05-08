// Full app e2e tests require a running database.
// Run via: docker compose up -d && npm run test:e2e
// Individual module e2e tests use mocked repositories and run without a DB.
describe('App bootstrap', () => {
  it('placeholder — see auth/users/chores/completions e2e specs', () => {
    expect(true).toBe(true);
  });
});
