styled((props) => {
  return <div {...props}>Thanks for all your hard work</div>;
})`
  text-align: left;
  transform: ${() => "translateX"}(100%);
`;

const longSingleArg = css`
  transform: ${veryLongConditionName ? "translateY" : "translateX"}(${translation + handleOffset}px);
`;

const longMultiArg = css`
  transform: ${fn}(veryLongArgumentNameOne, veryLongArgumentNameTwo, veryLongArgumentNameThree);
`;

const wordPrefixPlaceholder = css`
  transform: translate${axis}(${veryLongExpressionOne + veryLongExpressionTwo}px);
`;

const multipleValues = css`
  background: ${colorFn}(255, 0, 0, 0.5) ${otherLongExpressionHere ? "a" : "b"}(100%);
`;

const gridPlaceholder = css`
  grid-template-columns: ${fn}(3, 1fr);
`;

const gridAdjacentPlaceholders = css`
  grid-template-columns: ${a}${b};
`;

const spacedControls = css`
  transform: ${expr} (30px);
  grid-template-columns: ${fn} (3, 1fr);
  grid-template-columns: ${a} ${b};
`;
