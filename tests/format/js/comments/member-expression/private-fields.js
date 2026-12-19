class C {
  #b = 1;
  m() {
    return (
      this
        // c
        .#b + 1
    );
  }
  n() {
    this
      // c
      .#b;
  }
}
