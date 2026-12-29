class ExampleIterator {
  *[Symbol.iterator]() {
    <<<PRETTIER_RANGE_START>>>yield [1,2];<<<PRETTIER_RANGE_END>>>
  }
}

const   outside = 1;
