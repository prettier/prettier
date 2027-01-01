before(  );
function foo() {
  <<<PRETTIER_RANGE_START>>>// inside
  return  true;
}
// end<<<PRETTIER_RANGE_END>>>
after(  );
