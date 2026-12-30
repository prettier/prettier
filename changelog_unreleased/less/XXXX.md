#### Format detached rulesets passed to Less mixins (#XXXX by @SkillIssue-ni)

<!-- prettier-ignore -->
```less
// Input
.apply({color:red; padding:0});

// Prettier stable
.apply({color:red; padding:0});

// Prettier main
.apply({
  color: red;
  padding: 0;
});
```
