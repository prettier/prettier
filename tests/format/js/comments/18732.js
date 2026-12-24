M4 = {
  /* a long long long long long long long long long long long long long long comment */ [b in B]: string
};

M5 = {
  /* Multi
line */ [b in B]: string
};

M5_jsdoc = {
  /**
   * Multi
   * line
   */ [b in B]: string
};

M6 = {
  /* 61 */ [b in long_long_long_long_long_long_type | long_long_long_long_long_long_type]: string
};

M7 = {
  /* 71 */ [b in X]: long_long_long_long_long_long_type | long_long_long_long_long_long_type
};

M_short = { /* short */ a: 1 };

M_multi = {
  /* 11 */ /* 12 */ [b in B]: string,
  /* 11 */ /* a long long long long long long long long long long long long long long comment */ a: 1,
  /* Multi
line */ /* 12 */ b: 2,
  /* Multi
line */ ...rest,
  /* Multi
line */ method() {},
};

const {
  /* a long long long long long long long long long long long long long long comment */ a,
  /* Multi
line */ b: c,
  /* Multi
line */ ...other
} = obj;
