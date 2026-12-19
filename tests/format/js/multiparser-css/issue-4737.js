const foo = css`
  color: red;

  ${bool && css`
    border: 1px solid blue;

    ${bool2 && css`
      padding: 20px;
    `}
  `}
`;
